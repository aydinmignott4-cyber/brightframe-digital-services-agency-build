// Starter data. Loaded once; everything here is editable in the admin dashboard afterwards.
const services = [
  {
    slug: "social-media-graphics", name: "Social media graphics", art: "social",
    tagline: "Post designs that look like one brand, not five apps.",
    description: "Ready-to-post graphics sized for Instagram, Facebook and LinkedIn, designed around your colors, offers and photos.",
    packages: [
      ["Starter set", 3500, 3, 2, false, ["3 custom post designs", "Sized for one platform", "PNG files, ready to post"]],
      ["Month of posts", 8900, 6, 2, true, ["10 custom post designs", "Sized for two platforms", "Caption written for each post", "Matching story versions of 3 posts"]],
    ],
  },
  {
    slug: "flyers", name: "Flyers and promo graphics", art: "flyer",
    tagline: "One page, one offer, one clear next step.",
    description: "Flyers, menus, event posters and sale graphics for print or for sharing online.",
    packages: [
      ["Single flyer", 2500, 3, 2, true, ["One-sided flyer design", "Print-ready PDF", "Web version (PNG)"]],
      ["Promo bundle", 5900, 5, 3, false, ["Two-sided flyer design", "Print-ready PDF", "3 matching social graphics", "QR code to your website or menu"]],
    ],
  },
  {
    slug: "logo-design", name: "Logo design", art: "logo",
    tagline: "A mark that still works at the size of a thumbnail.",
    description: "Original logo concepts for your business, refined with you and delivered in every format you'll need.",
    packages: [
      ["Essential logo", 4900, 5, 2, true, ["2 logo concepts", "Final logo in color, black and white", "PNG, SVG and PDF files"]],
      ["Logo plus", 8900, 7, 4, false, ["4 logo concepts", "Everything in Essential", "Social profile icons", "Color codes and font names"]],
    ],
  },
  {
    slug: "website-creation", name: "Website creation", art: "site",
    tagline: "A real website for your business, built and launched.",
    description: "A clean, phone-friendly website that tells people what you do, where you are and how to buy from you.",
    packages: [
      ["Basic website", 14900, 7, 2, true, ["One-page website, up to 5 sections", "Works on phones, tablets and computers", "Contact form or click-to-call", "Basic search engine setup"]],
      ["Business website", 34900, 14, 3, false, ["Up to 5 pages", "Everything in Basic", "Photo gallery or menu page", "Google Business Profile link-up", "30 days of small fixes after launch"]],
    ],
  },
  {
    slug: "website-redesign", name: "Website redesign", art: "redesign",
    tagline: "Keep your address. Replace what's behind it.",
    description: "We rebuild the look and layout of your current site so it loads quickly, works on phones and guides visitors to contact you.",
    packages: [
      ["Refresh", 19900, 10, 2, true, ["Redesign of up to 3 pages", "Phone-friendly layout", "Rewritten headlines and buttons", "Existing content carried over"]],
      ["Full rebuild", 39900, 18, 3, false, ["Redesign of up to 8 pages", "Everything in Refresh", "New copy for key pages", "Redirects from your old pages"]],
    ],
  },
  {
    slug: "business-content", name: "Business content writing", art: "content",
    tagline: "The words you keep meaning to write.",
    description: "AI-assisted, human-edited writing: website copy, business descriptions, emails and captions in your voice. Every piece is reviewed by a person before you receive it.",
    packages: [
      ["Content starter", 3900, 3, 2, true, ["Business description in 3 lengths", "10 social captions", "Edited and fact-checked with you"]],
      ["Content kit", 8900, 6, 2, false, ["Copy for up to 4 web pages", "3 marketing emails", "20 social captions", "Simple tone-of-voice notes"]],
    ],
  },
  {
    slug: "branding-package", name: "Business branding package", art: "brand",
    tagline: "Logo, colors, type and templates that belong together.",
    description: "Everything a new business needs to look consistent from its first invoice to its first storefront sign.",
    packages: [
      ["Brand basics", 9900, 8, 3, true, ["Logo with 2 starting concepts", "Color palette and font pairing", "Business card design", "One-page brand guide"]],
      ["Brand complete", 19900, 14, 4, false, ["Everything in Brand basics", "3 social media templates", "Flyer or letterhead design", "Email signature"]],
    ],
  },
];

// Concept work: designed for invented businesses and labelled that way on the site.
const portfolio = [
  ["Marrow & Rye", "Website creation", "A one-page site for an invented neighborhood bakery. The opening hours and the day's bake come first, because that is what people check for.", "site"],
  ["Tidewater Plumbing", "Logo design", "A pipe elbow that doubles as a letter T, for an invented plumbing company. Drawn to survive on a van door and a phone icon.", "logo"],
  ["Saturday Market", "Flyers and promo graphics", "A poster for an invented farmers' market. The day is the headline; everything else is a detail.", "flyer"],
  ["Fern Street Yoga", "Social media graphics", "A three-post set for an invented yoga studio, built on one shape so the feed holds together.", "social"],
  ["Northlight Coffee", "Business branding package", "Logo, palette, cup and card for an invented roaster, built around a rising sun.", "brand"],
  ["Hollis Auto Repair", "Website redesign", "Before and after for an invented garage: a wall of text becomes three services and a phone number.", "redesign"],
];

const faqs = [
  ["How does ordering work?", "Pick a service and a package, tell us about your business, add any photos or logos, and pay by card. Your order appears in your account straight away, and you can follow each step there."],
  ["How long will my project take?", "Each package lists its delivery time in days. The clock starts when we accept your order, which happens after we check that we have what we need from you."],
  ["What if I don't like the first version?", "Every package includes rounds of changes; the number is listed on the package. When your work is ready, open your order, choose \"Request changes\" and tell us what to adjust."],
  ["Do you offer refunds?", "If we can't take on your order, you get a full refund. If you cancel before work starts, you also get a full refund. After work starts, see our terms for how partial refunds work."],
  ["Who owns the finished work?", "You do. Once your order is paid and complete, the final files are yours to use for your business."],
  ["Do you use AI?", "Sometimes, mainly for first drafts of written content. A person reviews and edits everything before it reaches you."],
  ["Does the website price include hosting and a domain?", "No. You buy your domain and hosting in your own name so you always control them. We'll recommend low-cost options and set them up with you."],
  ["Is my payment secure?", "Card payments are handled by Stripe on Stripe's own checkout page. We never see or store your card number."],
];

const privacy = `## What we collect
When you create an account we collect your name, email address, and, if you choose to add them, your business name and phone number. When you place an order we collect the details and files you send us about your project. When you use the contact form we collect what you write there.

## What we don't collect
We never see or store your card number. Payments are processed by Stripe, which handles your card details under its own privacy policy.

## How we use it
We use your information to deliver your order, answer your questions, keep records of payments, and keep the website secure. We do not sell your information.

## Who we share it with
We use a small number of service providers to run the business: a hosting company, a database provider, Stripe for payments, an email delivery provider, and an AI provider that may process text from your project brief to help us draft content. They may only use your information to provide their service to us.

## Cookies
We use one essential cookie to keep you signed in, and one that remembers how you found us (for example, a referral link) for up to 30 days. We do not use advertising cookies.

## How long we keep it
We keep order and payment records for as long as tax and accounting rules require. You can ask us to delete your account and project files at any time, and we will remove everything we are not legally required to keep.

## Your choices
You can ask for a copy of your information, ask us to correct it, or ask us to delete it by using the contact page. Every marketing email we send includes a way to opt out.

## Children
This website is for businesses and is not directed to anyone under 18.`;

const terms = `## The agreement
By creating an account or placing an order you agree to these terms. "We" means Brightframe Digital. "You" means the person or business placing the order.

## Orders
Each package describes what is included, the delivery time and the number of change rounds. After payment we review your order. If we can't take it on, we refund you in full.

## What we need from you
You agree to give us accurate information and to respond to questions promptly. Delivery times pause while we wait for information we need. You confirm that you have the right to use any text, images or logos you send us.

## Changes
Your package includes a set number of change rounds. A change round adjusts the work within the original brief. New pages, new concepts or a new direction are priced separately, and we will always tell you the price first.

## Refunds
- Before work starts: full refund.
- After work starts but before the first delivery: refund of the part not yet completed, usually 50%.
- After delivery: if the work does not match the brief and we can't fix it within your change rounds, we refund in full or in part, depending on what you keep.

## Ownership
Once your order is paid in full and completed, you own the final files. Fonts, stock images and software used in the work remain under their own licenses. We may show finished work in our portfolio unless you ask us not to.

## Approval
When we deliver, please review within 14 days. If we hear nothing in that time we may mark the order complete.

## Acceptable use
We don't take on work that is illegal, deceptive, hateful, or that infringes someone else's rights.

## Results
We work hard to help your business look its best, but we can't promise specific sales, traffic or search rankings.

## Liability
To the extent the law allows, our total liability for an order is limited to the amount you paid for it.

## Changes to these terms
If we update these terms, the version shown when you placed your order applies to that order.`;

const outreach = [
  ["No website found", "A website for {{business}}",
`Hi {{contact}},

I was looking for {{business}} online and couldn't find a website, so I wanted to ask: is that something you've been meaning to get to?

I run Brightframe Digital. I build simple, phone-friendly sites for small businesses, starting at {{website_price}}, with your hours, services and a tap-to-call button.

If it's useful, I can send you a free one-page mockup for {{business}} so you can see it before deciding anything. Want me to?

{{sender}}
Brightframe Digital
{{site}}`],
  ["Website needs work", "Your website on a phone",
`Hi {{contact}},

I looked at the {{business}} website on my phone and noticed [ONE SPECIFIC THING, e.g. the phone number can't be tapped]. It's probably costing you a few calls.

I redesign small business sites for a fixed price. I'm happy to send a screenshot showing what I'd change, free, and you can use the idea either way.

Should I send it over?

{{sender}}
Brightframe Digital
{{site}}`],
  ["Social media graphics", "A few posts for {{business}}",
`Hi {{contact}},

I came across {{business}} on social media and liked [SOMETHING SPECIFIC]. I design post graphics for small businesses: three custom designs from {{social_price}}, sized and ready to post.

If you tell me one offer you're running this month, I'll sketch a sample so you can see the style first.

{{sender}}
Brightframe Digital
{{site}}`],
  ["Follow-up (4-5 days later)", "Re: {{business}}",
`Hi {{contact}},

Just following up on my note from last week in case it got buried. The offer of a free sample for {{business}} still stands.

If now isn't the time, no problem. Just let me know and I won't write again.

{{sender}}
Brightframe Digital
{{site}}`],
  ["Ask for a review", "How did we do?",
`Hi {{contact}},

Thanks again for trusting me with your project. If you have two minutes, would you reply with a sentence or two about how it went and what it's done for {{business}}? With your OK, I'll quote it on my website.

Honest feedback is welcome, including anything I could do better.

{{sender}}
Brightframe Digital`],
  ["Check in with a past customer", "Anything {{business}} needs this month?",
`Hi {{contact}},

It's been about a month since we finished your project. How is it working out?

If you have a sale, event or season coming up, I can turn around a flyer or a set of posts in a few days. Reply with what's coming up and I'll suggest the simplest option.

{{sender}}
Brightframe Digital
{{site}}`],
];

const social = [
  ["Introduce yourself", "I design websites, logos and graphics for small businesses, all online and at fixed prices.\n\nIf your business still doesn't have a website, tell me what you do in the comments and I'll reply with the three things I'd put on your homepage.\n\n{{site}}"],
  ["Before and after", "Before: a wall of text and a phone number you couldn't tap.\nAfter: three services, one button, and it works on a phone.\n\nThis is a concept project I made to show what a redesign can do. Want to see yours? Message me your link.\n\n#smallbusiness #webdesign"],
  ["Quick tip", "Open your business website on your phone right now.\n\nCan you tap the phone number? Can you find your hours in five seconds?\n\nIf not, those are the first two things to fix."],
  ["Limited offer", "I'm taking on [NUMBER] logo projects this month from {{logo_price}}: two concepts, two rounds of changes, and every file format you need.\n\nBook here: {{site}}"],
  ["Referral ask", "Know someone who just opened a business? Send them my way.\n\nEvery Brightframe customer gets a referral link in their account.\n\n{{site}}"],
];

export async function seed(tx) {
  for (const [i, s] of services.entries()) {
    const [{ id }] = await tx`insert into services (slug, name, tagline, description, art, sort)
      values (${s.slug}, ${s.name}, ${s.tagline}, ${s.description}, ${s.art}, ${(i + 1) * 10}) returning id`;
    for (const [j, [name, price, days, rev, featured, features]] of s.packages.entries())
      await tx`insert into packages (service_id, name, price_cents, delivery_days, revisions, featured, features, sort)
        values (${id}, ${name}, ${price}, ${days}, ${rev}, ${featured}, ${features}, ${(j + 1) * 10})`;
  }
  for (const [i, [title, category, description, art]] of portfolio.entries())
    await tx`insert into portfolio (title, category, description, is_concept, art, sort) values (${title}, ${category}, ${description}, true, ${art}, ${(i + 1) * 10})`;
  for (const [name, subject, body] of outreach) await tx`insert into templates (kind, name, subject, body) values ('outreach', ${name}, ${subject}, ${body})`;
  for (const [name, body] of social) await tx`insert into templates (kind, name, body) values ('social', ${name}, ${body})`;

  const content = {
    announcement: "",
    hero_title: "Your business is good. Make it look that way.",
    hero_text: "Websites, logos and graphics at fixed prices. Order online, follow the work as it happens, and own everything when it's done.",
    about_title: "A small studio for small businesses.",
    about_text: `Brightframe Digital is an independent online studio. We make websites, logos, graphics and written content for businesses that don't have a marketing department.

Good design often gets priced and explained as if every customer were a corporation. We do it differently: every package has a fixed price, a delivery time and a list of what you get. You see all of it before you pay.

Everything happens online. You order here, send your photos and notes here, and get your finished files here, so there are no meetings to schedule and nothing to install.`,
    contact_email: "",
    contact_phone: "",
    postal_address: "",
    sender_name: "",
    faqs: JSON.stringify(faqs.map(([q, a]) => ({ q, a }))),
    privacy, terms,
  };
  for (const [key, value] of Object.entries(content)) await tx`insert into content (key, value) values (${key}, ${value})`;
}
