// Trial rates. Each tuple is [fixed crystals, equivalent minutes].
const repetition=[1,3] as const
export const balance={
 version:'0.8.1-1',startChapter:1,growth:1.07,excellent:9,threshold:25,
 hourly:{gold:120,xp:80,essence:12,wood:10},
 rates:{sleep:[50,120],excellent:[200,360],strength:[400,480],task:[50,60],
  pushups:repetition,squats:repetition,abs:repetition},
 // Weights in thousandths, with an explicit no-prize outcome.
 loot:{gift:100,capsule:50,ticket_normal:50,ticket_gold:10,skill_book:10,chest_sr:5,chest_ssr:1}
} as const
