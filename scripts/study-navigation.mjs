const engines={turboshaft:'helicopter',turboprop:'turboprop',turbofan:'turbofan'};
export function addStudyNavigation(html,study,version=''){
  if(!engines[study])throw new Error('Unknown material study: '+study);
  if(html.includes('id="study-return-script"'))return html;
  if(!html.includes('</body>'))throw new Error('Material study has no closing body: '+study);
  return html.replace('</body>',`<script type="module" id="study-return-script" data-study="material" data-engine="${engines[study]}" src="../src/study-navigation.js${version?'?v='+version:''}"></script></body>`);
}
