/** The 30-day plan. Shown as a checklist in the dashboard and copied into docs/LAUNCH_PLAN.md. */
export type Day = { day: number; title: string; tasks: string[] };
export const WEEKS: { title: string; goal: string; days: Day[] }[] = [
  { title: "Week 1: Get open", goal: "Your site is live, you've bought your own service once, and three samples are ready to show.", days: [
    { day: 1, title: "Put the site online", tasks: ["Create your database and hosting accounts and deploy (launch guide, steps 1 to 3)", "Sign in to the dashboard and read each page once", "Check that your business name is free to use: search it on Google, social media and uspto.gov"] },
    { day: 2, title: "Connect payments", tasks: ["Create a Stripe account and add your test keys", "Place a test order from your phone using card 4242 4242 4242 4242", "Refund it from the dashboard"] },
    { day: 3, title: "Make it yours", tasks: ["Rewrite the About page in your own words", "Add your contact email and postal address in Website content", "Read the terms and privacy policy and change anything that doesn't match how you'll work"] },
    { day: 4, title: "Make sample 1: a website", tasks: ["Pick a type of business you know, such as a salon or a taco truck", "Build a one-page sample site for an invented one", "Time yourself, and write down the hours"] },
    { day: 5, title: "Make samples 2 and 3", tasks: ["Design one logo and one set of three social posts", "Add all three to your portfolio, marked as concept projects"] },
    { day: 6, title: "Set up your profiles", tasks: ["Create a Facebook page, an Instagram business profile and a LinkedIn page", "Use the same logo, description and website link on each", "Post the \"Introduce yourself\" template, edited to sound like you"] },
    { day: 7, title: "Tell people you know", tasks: ["List 20 people you know who own, manage or work in a small business", "Message 10 of them one by one: say what you do and ask who they know", "Check your local rules on registering a business and on sales tax"] },
  ] },
  { title: "Week 2: Start conversations", goal: "50 businesses on your list, 30 contacted, and your first paying customer.", days: [
    { day: 8, title: "Build your first list", tasks: ["Use Find businesses for your own town and add 25 leads", "Look up each one on Google and note one specific thing you could fix", "Delete the ones that already have a good website"] },
    { day: 9, title: "First outreach", tasks: ["Contact 5 leads with the \"No website found\" template, each one personalized", "Message the other 10 people from your day 7 list"] },
    { day: 10, title: "Make a free sample", tasks: ["Choose your best lead and mock up their homepage in under an hour", "Send them a picture of it with one question: want me to finish it?", "Contact 5 more leads"] },
    { day: 11, title: "Go where owners talk", tasks: ["Join 5 local Facebook groups for businesses or your town, and read their rules", "Answer 3 questions helpfully, with no pitch", "Contact 5 more leads"] },
    { day: 12, title: "Open a second door", tasks: ["Create a Fiverr or Upwork profile with one narrow offer, such as logos for food trucks", "Use your samples and be clear that they're samples", "Contact 5 more leads"] },
    { day: 13, title: "Follow up", tasks: ["Work through the follow-ups on your dashboard; many replies come from the second message", "Post the \"Quick tip\" template"] },
    { day: 14, title: "Review the week", tasks: ["Count messages sent, replies and quotes in Growth", "Keep the message that got the most replies and rewrite the worst one", "Add 25 more leads"] },
  ] },
  { title: "Week 3: Deliver and collect proof", goal: "Two or three paying customers, one finished project and one real review.", days: [
    { day: 15, title: "Make a first-customer offer", tasks: ["Create a code like FIRST5: 20% off, 5 uses", "Offer it to everyone who replied but hasn't ordered", "Contact 5 new leads"] },
    { day: 16, title: "Deliver well", tasks: ["If you have an order, send your first version a day early", "If not, make another free sample for a warm lead", "Send one update to every open customer"] },
    { day: 17, title: "Try one industry", tasks: ["Pick the industry that has replied most", "Make one sample for it and contact 8 businesses of that type"] },
    { day: 18, title: "Call or visit", tasks: ["Phone 5 leads, or message them on social media if you'd rather not call", "Ask one question: how do new customers find you?"] },
    { day: 19, title: "Ask for a review", tasks: ["Send the \"Ask for a review\" template to anyone whose work is finished", "Set up a Google Business Profile if you qualify, so reviews have a public home", "Share your work, with the customer's permission"] },
    { day: 20, title: "Follow up", tasks: ["Clear every follow-up on your dashboard", "Send old quotes one short message: still interested, or shall I close this?"] },
    { day: 21, title: "Review the week", tasks: ["Work out your hourly rate: price divided by hours spent, for each job", "Raise the price of anything that paid under $15 an hour", "Add 25 more leads"] },
  ] },
  { title: "Week 4: Make it repeat", goal: "Five paying customers in total, and at least one buying again.", days: [
    { day: 22, title: "Sell the next thing", tasks: ["Message each past customer with one specific next step, such as posts to announce their new site", "Offer it at your normal price"] },
    { day: 23, title: "Ask for introductions", tasks: ["Send every happy customer their referral link from their account page", "Decide on your thank-you, such as a $15 code for each referral who orders"] },
    { day: 24, title: "Find partners", tasks: ["List 10 people who serve the same owners: printers, bookkeepers, photographers", "Message 5 and offer to send work both ways"] },
    { day: 25, title: "Add a monthly service", tasks: ["Add a package such as \"8 posts for this month\" for $79; the site takes one payment per order, so customers reorder each month", "Offer it to your two best customers, and set a follow-up to remind them before each month ends"] },
    { day: 26, title: "Outreach push", tasks: ["Contact 10 new leads in your best industry", "Post the \"Before and after\" template with your own work"] },
    { day: 27, title: "Speed up", tasks: ["Turn your most repeated design into a template you can reuse", "Save your best messages in Templates"] },
    { day: 28, title: "Follow up", tasks: ["Clear every follow-up", "Send a check-in to every customer from weeks 2 and 3"] },
    { day: 29, title: "Do the numbers", tasks: ["Download your Stripe report and list your costs", "Set aside about 25% to 30% of profit for tax, and check the right amount with a tax professional"] },
    { day: 30, title: "Plan month two", tasks: ["Compare results with your goals: customers, revenue and hours", "Choose one service and one industry to focus on", "Set next month's target: how many messages, and how many orders"] },
  ] },
];

export const GUIDE: { title: string; body: string }[] = [
  { title: "Finding your first 5 customers", body: "Expect the first one or two to come from people you know, and the rest from direct messages. As a planning guess, 100 personalized messages might bring about 10 replies and 2 to 4 orders. Your numbers will differ, so track them and adjust. The free sample is your strongest tool: owners find it easier to say yes to something they can see." },
  { title: "Advertising with almost no money", body: "Spend time first: local Facebook groups, a helpful post three times a week, and direct messages. Don't pay for ads until you've made at least five sales and know which offer works. Then test $5 a day for a week on that one offer." },
  { title: "Approaching local businesses online", body: "Write to one business at a time and mention something only they would recognize. Keep it under 100 words and ask one easy question. Follow up once or twice, 4 to 5 days apart, then stop. If someone says no, mark them do not contact. Commercial email in the US must have an honest subject line, your postal address and a way to opt out." },
  { title: "Building a portfolio without clients", body: "Invent a business and do the job properly, then label it as a concept. Never present sample work as client work. Swap samples out for real projects as they come in, and ask permission before you show them." },
  { title: "Pricing", body: "Your starting prices are low so that you can collect proof quickly. At $149, a website that takes 10 hours pays about $15 an hour, so reuse layouts and keep to the package. After your first five customers, raise prices by 20% to 30%, and again whenever you're booked two weeks ahead." },
  { title: "Getting reviews", body: "Ask within a day of approval, while the customer is pleased. Make it easy: ask what the problem was, what changed, and whether they'd recommend you. Only publish real words from real customers, with their permission. Don't offer a discount in return for a positive review." },
  { title: "Turning one job into many", body: "Every job has a natural next one: a logo leads to a business card, a website leads to monthly posts, a flyer leads to the next event. Suggest one thing at delivery and one thing a month later. Monthly packages make income steadier than one-off jobs." },
  { title: "Your 2 to 4 hours a day", body: "First 45 minutes: outreach and follow-ups, before anything else. Next 60 to 150 minutes: customer work. Last 15 minutes: reply to messages and set tomorrow's follow-ups. When you're busy, protect the outreach time, because it's next month's income." },
  { title: "Getting to $500, then $1,000 a month", body: "$500 is, for example, 2 basic websites ($298), 2 logos ($98) and 3 sets of social graphics ($105). $1,000 is 3 basic websites ($447), 2 branding packages ($198), 3 logos ($147) and 3 monthly post packages at $79 ($237). Many beginners need two to four months to reach $500, and some take longer. No plan can guarantee it, but steady outreach is the part you control." },
];
