import type { Metadata } from "next";
import Legal, { type LegalSection } from "@/components/Legal";

export const metadata: Metadata = { title: "Terms of Service – FlyDollar" };

/* Keep these true to how the site works. Change `updated` below when the text changes. */
const SECTIONS: LegalSection[] = [
  { title: "Who can join", body: [
    "You must be at least 18 years old and allowed to use a service like this where you live. Joining is free.",
    "Before your account is created you may have to pass a short quiz about how FlyDollar works. If you don't pass, you have to wait before you can try again. Welcome points for passing are given once per person.",
    "Only one account is allowed per person and per household. Give a real email address, keep your password to yourself, and tell us if you think someone else is using your account.",
  ] },
  { title: "Earning points", body: [
    "You earn points by completing surveys, offers and tasks from our partners. Each partner sets its own rules and decides who qualifies and whether something was completed. You may not qualify for every survey.",
    "Points are added once the partner confirms to us that you finished. That is often quick but can take longer, and we can't add points for something a partner hasn't confirmed.",
    "If a partner reverses a survey or offer, for example because of false answers or fraud, we take those points back. This can make your balance negative.",
  ] },
  { title: "Ranks", body: [
    "Your Profile shows your rank and what each rank gets, such as extra points on credited offers or more offerwalls. Ranks go up and down with your activity: credited offers, staying in an offerwall until you are credited, chargebacks, and days without a credited offer.",
    "If a partner reverses an offer, the extra points you got for it are taken back too. We can change the ranks and their benefits. Changes don't affect points you already have.",
  ] },
  { title: "What points are", body: [
    "1,000 points are worth $1.00 when you cash out. Amounts in your own currency are for information and follow a daily exchange rate. Points are a reward. They are not money, a bank deposit or property, and you can't sell them or give them to someone else.",
    "If points were added by mistake, we can correct your balance.",
  ] },
  { title: "Cashing out", body: [
    "Once you reach the minimum for a cash-out option, you can request a payment on the Cash out page. The points leave your balance when you ask.",
    "Gift cards marked Instant give you a claim code right away. Once you have the code, it can't be exchanged or returned for points. Check that the card works in your country before you redeem it.",
    "We check all other requests before paying, so they are usually not instant. Crypto that was sent can't be called back, so check your address before you send a request. If we reject a request, the points go back to your balance and we may add a note with the reason.",
    "Make sure the payment details you enter are correct. We may not be able to recover a payment sent to the wrong address you gave us. Payment providers can charge their own fees.",
    "Cash-out options and their minimums can change. Some are only offered in certain countries, and you see the ones for yours. You are responsible for any tax on what you earn.",
  ] },
  { title: "Virtual Game Card (VGC)", body: [
    "Each member gets one Virtual Game Card. You need it, activated, for every cash-out, and you confirm the cash-out with its number, EXP date and PIN. It is not a bank or payment card, only works on FlyDollar and can't be given to someone else. The balance it shows is your points balance.",
    "Activating the card costs points. The price depends on your rank, and you see it before you activate. The card then renews every Friday (US Pacific time) for the renewal fee shown on the Cash out page, also when you don't visit. The first renewal is on the first Friday at least 5 days after you activate. Fees are not returned.",
    "If you don't have enough points for a renewal, the fee makes your balance negative and the card stops. No more fees are taken while it is stopped. It works again once your balance is back at zero or higher.",
    "You can cancel the card any time on the Cash out page, and there are no renewals after that. Activating it again costs the activation fee of your rank, and never less than a renewal. If a card is never activated, no fees are taken.",
    "Keep the PIN to yourself. After several wrong tries the card is locked for a short time. We can block a card if we see misuse. We can change the fees; a new renewal fee shows on the Cash out page before it is taken.",
  ] },
  { title: "Bonus codes, credits and the game", body: [
    "Bonus codes can be limited to certain ranks. Each member can use a bonus code once. Codes can run out or expire. Bonus points can be cashed out.",
    "FlyDollar Credits are only for playing the game on this site. They have no cash value and can't be turned back into points. Each game costs one credit, the result is decided by chance, and a win is not guaranteed. Don't play where games like this aren't allowed.",
  ] },
  { title: "What isn't allowed", body: [
    [
      "Having a second account in the same household, or using someone else's",
      "False or careless survey answers",
      "Hiding or faking your location, for example with a VPN or proxy",
      "Bots, scripts, emulators or anything else that completes offers for you",
      "Fake sign-ups, stolen payment cards or other fraud against us or our partners",
      "Trying to break into, overload or copy the site",
    ],
  ] },
  { title: "Chat", body: [
    "Chat is open to members with Silver rank or higher. If you lose your rank, chat closes until you reach Silver again. Support stays open to everyone.",
    "Be decent to other members. Don't post threats, hate, sexual content, scams, advertising or anyone's private information. Moderators can delete messages and mute members.",
  ] },
  { title: "Breaking the rules", body: [
    "If you break these terms, we may remove the points involved, reject cash-outs, mute you or suspend your account. A suspended account can't open surveys and offers, chat or cash out. You can still write to Support if you think we got it wrong.",
    "If your Completion rate falls below 90%, because you often leave offerwalls before you are credited, we can deactivate (suspend) your account. You see a warning before that.",
    "We check for VPNs, proxies and second accounts automatically when you sign up or log in, and suspend the account if we find one. If several people in your home want to use FlyDollar, ask Support first.",
    "You can stop using FlyDollar at any time and ask us through Support to close your account. Cash out first: points in a closed account are lost.",
  ] },
  { title: "Partner sites", body: [
    "Surveys and offers belong to independent companies with their own terms and privacy policies. We don't control them. If you buy something or start a subscription to complete an offer, that agreement is between you and that company, including cancelling it.",
  ] },
  { title: "Our responsibility", body: [
    "We provide FlyDollar as it is. We can't promise that it will always be available, free of errors, or that there will always be surveys and offers for you.",
    "As far as the law allows, we are not responsible for indirect losses, or for losses caused by partner sites or payment providers. Nothing in these terms takes away rights that the law gives you and that can't be waived.",
  ] },
  { title: "Changes", body: [
    "We may update these terms or change parts of the site. The date at the top shows the latest version. If you keep using FlyDollar after a change, the new version applies to you.",
  ] },
  { title: "Contact", body: ["Log in and write to us under Support in the chat panel. Support is open to every member."] },
];

export default function Page() {
  return <Legal href="/terms.cgi" updated="December 27, 2026" intro="These are the rules for using FlyDollar. By creating an account or using the site, you agree to them." sections={SECTIONS} />;
}
