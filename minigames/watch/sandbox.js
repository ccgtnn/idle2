// Separate launch path. Never called by the campaign or written to dist/watch.html.
const trialTeam = RP([], true)
ul({ render: () => Si(Fa, {team:trialTeam, atlas:Di, trial:true, cleared:0}) }).mount('#app')
