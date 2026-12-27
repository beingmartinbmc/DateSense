import type { AnalysisResponse, ReplyTone } from './models/analysis.model';

export const SAMPLE_CHAT = `You: ok your bio says you'll judge my playlist so I have to know — what's the most embarrassing song on yours?
Alex: haha bold of you to assume I'd admit it
Alex: ...fine. there's an unreasonable amount of early 2010s pop on there
You: that's not embarrassing that's elite taste actually
You: top 3 desert island songs, go
Alex: oof putting me on the spot
Alex: lol idk i'd have to think about it
You: take your time, this is a very serious interview
Alex: haha
You: so the true-crime thing — are you the type who solves it before the episode ends or the type who gets too scared to sleep
Alex: little of both honestly
You: respectable. there's a great true crime themed trivia night at the pub on 5th btw, could be fun
Alex: oh nice maybe!`;

// Curated examples keep every demo tone usable without a gateway key or quota.
export const SAMPLE_REPLIES: Record<ReplyTone, string[]> = {
  Balanced: [
    'trivia’s thursday at 7, want to team up?',
    'if trivia’s a maybe, how about coffee this weekend?',
    'i’m free thursday if you want to test those detective skills',
    'you bring the true crime expertise, i’ll handle the 2010s pop round?',
    'what’s more your thing, trivia night or a chill coffee?',
  ],
  Playful: [
    'would detective alex be available for a case on thursday at 7?',
    'how much of a maybe are we talking? should i start thinking of team names?',
    'i promise the trivia host asks better questions than i do',
  ],
  Flirty: [
    'i’d mostly be going for the company. thursday?',
    'we could skip the mystery and go straight to a coffee date',
    'i have a feeling you’d be a pretty cute teammate',
  ],
  Bold: [
    'let’s make it a date. thursday at 7?',
    'i’m voting we solve a case together this week. you in?',
    'my pitch is trivia thursday, loser buys fries',
  ],
  Direct: [
    'want to go together on thursday?',
    'it starts at 7 on thursday. are you free?',
    'would you rather meet for coffee instead?',
  ],
  Genuine: [
    'i’ve liked talking to you. want to keep it going over coffee?',
    'i’d love to meet up if you’re up for it. does thursday work?',
    'that playlist confession made me smile. want to swap more stories over coffee?',
  ],
  Funny: [
    'i can offer one correct answer and incredible moral support on thursday',
    'the only mystery i’ve solved lately is where i left my keys. i need backup',
    'my detective skills peaked at finding the skip intro button',
  ],
  Unhinged: [
    'i’ve made a tiny detective hat for my brain. are we doing this thursday?',
    'breaking news, local trivia team still missing its one qualified member. you in?',
    'i’m bringing a red string board just to figure out your top 3 songs',
  ],
};

export const SAMPLE_RESULT: AnalysisResponse = {
  attraction_score: 56,
  ghosting_risk: 48,
  conversation_health: 62,
  response_effort_balance: 38,
  meetup_readiness: 45,
  confidence_score: 78,
  rizz_score: 73,
  conversation_stage: 'Building Rapport',
  momentum: 'Fading',
  archetype: 'The Polite Maybe',
  brutal_verdict: 'They’re happy to play along, but you’re doing all the work to keep it going.',
  rizz_roast: 'You’ve got great questions. Somewhere along the way this turned into a podcast.',
  insights: [
    'Alex went from sharing a guilty pleasure to one-line answers. The energy dipped after the playlist exchange.',
    'You floated trivia as an idea. A “maybe” makes sense when there’s no day or time to say yes to.',
  ],
  green_flags: ['Alex teased you back and opened up about their taste in music.'],
  red_flags: ['They haven’t asked you a single question or suggested a plan of their own.'],
  fake_golddigger_risk: 'None',
  fake_golddigger_reason: 'No requests for money or favors appear in this exchange.',
  next_move:
    'Give trivia a day and time. If Alex stays vague without suggesting another day, leave the next move to them.',
  reply_suggestions: SAMPLE_REPLIES.Balanced,
  date_ideas: [
    'Team up for true-crime trivia at the pub on 5th.',
    'Trade guilty-pleasure playlists over iced coffee.',
  ],
  conversation_digest: SAMPLE_CHAT,
};
