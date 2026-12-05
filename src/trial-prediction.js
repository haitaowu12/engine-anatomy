// Learner predictions inspect the existing plant observation; they never run
// a second engine model or infer success from a scenario name.
export const PREDICTION_CHECKPOINT = 30;
export const TARGET_BANDS = Object.freeze({speed: .01, torque: 2});

export function predictionChoices(kind) {
  if (kind === 'turboprop') return [
    ['met', 'Propeller speed and requested torque both reach their target bands'],
    ['speed-only', 'Propeller speed recovers, but requested torque remains unmet'],
    ['off-speed', 'Propeller speed stays outside its target band']
  ];
  if (!['helicopter', 'turbofan'].includes(kind)) throw new RangeError('Unknown engine architecture.');
  const shaft = kind === 'turbofan' ? 'Fan' : 'Rotor';
  return [
    ['met', `${shaft} speed reaches its target band`],
    ['below', `${shaft} speed remains below its target band`],
    ['above', `${shaft} speed remains above its target band`]
  ];
}

export function assessTrialOutcome(kind, d) {
  predictionChoices(kind);
  const values = [d.np, d.speedReference, d.qPower, d.netP, d.netG, d.qGas];
  if (kind === 'turboprop') values.push(d.torqueReference, d.controlError);
  if (!values.every(Number.isFinite)) throw new RangeError('A finite plant observation is required.');
  const speedMet = Math.abs(d.np - d.speedReference) < TARGET_BANDS.speed;
  const torqueMet = kind !== 'turboprop' || Math.abs(d.controlError) < TARGET_BANDS.torque;
  const outcome = kind === 'turboprop'
    ? speedMet ? torqueMet ? 'met' : 'speed-only' : 'off-speed'
    : speedMet ? 'met' : d.np < d.speedReference ? 'below' : 'above';
  const balanced = Math.abs(d.netP) < .01 * Math.max(1, Math.abs(d.qPower))
    && Math.abs(d.netG) < .01 * Math.max(1, Math.abs(d.qGas));
  const speedName = kind === 'turbofan' ? 'Fan / LP speed N1' : kind === 'turboprop' ? 'Propeller speed / Np' : 'Rotor speed / Np';
  const readings = [
    {name: speedName, actual: (d.np * 100).toFixed(1) + '%', target: (d.speedReference * 100).toFixed(1) + '%'},
    ...(kind === 'turboprop' ? [{name: 'Turbine-side torque', actual: d.qPower.toFixed(1) + ' N·m', target: d.torqueReference.toFixed(1) + ' N·m'}] : []),
    {name: 'Active limit', actual: d.limit, target: 'Read from the fuel controller'}
  ];
  const explanation = kind === 'turboprop'
    ? outcome === 'speed-only'
      ? 'The separate propeller governor adjusts pitch to absorb the available torque. It can hold speed while the engine misses the torque request. Check both readings before concluding that the requested power is available.'
      : outcome === 'met'
        ? 'The engine fuel loop supplies the requested torque; the separate propeller governor adjusts blade pitch to hold speed. The two readings test two different control objectives.'
        : 'The propeller-speed objective is not met at this checkpoint. Compare the speed error, torque request and active limit; a time marker alone does not establish recovery.'
    : speedMet
      ? kind === 'turbofan'
        ? 'The fuel controller has brought the LP spool into its N1 target band. Each spool still has its own torque balance; matching N1 does not make HP and LP shaft speeds equal.'
        : 'The engine governor has brought the connected power shaft and rotor into the speed target band. Fuel and turbine torque respond to rotor load; the engine controller does not directly set rotor pitch.'
      : 'The speed request is not met at this checkpoint. Read the active limit and the shaft torque balance together: a balanced shaft can settle outside the requested speed band.';
  return {outcome, speedMet, torqueMet, balanced, readings, explanation,
    title: predictionChoices(kind).find(([id]) => id === outcome)[1],
    bands: `Target bands: speed within ${TARGET_BANDS.speed * 100} percentage point` + (kind === 'turboprop' ? `; torque within ${TARGET_BANDS.torque} N·m.` : '.')};
}

const contextKey = ({kind, scenario, inputs}) => JSON.stringify([
  kind, scenario, ...Object.entries(inputs).sort(([a], [b]) => a.localeCompare(b))
]);

export function createTrialPrediction() {
  let choice = null, started = null;
  return {
    get choice() { return choice; },
    get running() { return started !== null; },
    choose(kind, value) {
      if (started !== null) return false;
      if (!predictionChoices(kind).some(([id]) => id === value)) throw new RangeError('Unknown prediction.');
      choice = value;
      return true;
    },
    start(context) { started = contextKey(context); },
    invalidate() { choice = null; started = null; },
    inspect(context, state, observation) {
      if (started !== null && contextKey(context) !== started) this.invalidate();
      if (started === null || state.t < PREDICTION_CHECKPOINT - 1e-8) return null;
      const result = assessTrialOutcome(context.kind, observation);
      const atCheckpoint = Math.abs(state.t - PREDICTION_CHECKPOINT) < 1e-8;
      return {...result, time: state.t, choice, atCheckpoint,
        correct: choice === null || !atCheckpoint ? null : result.outcome === choice};
    }
  };
}
