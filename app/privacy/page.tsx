import type { Metadata } from "next";
import Legal, { type LegalSection } from "@/components/Legal";

export const metadata: Metadata = { title: "Privacy Policy – FlyDollar" };

/* Keep this true to the code: what is stored (lib/db.ts), what partners get (the wall links in
   Admin → Offerwalls) and what members see (app/api/logs, app/api/chat). Change `updated` below when the text changes. */
const SECTIONS: LegalSection[] = [
  { title: "What we collect", body: [
    [
      "Account: your email address, your name if you give one, and your password. The password is stored only in a scrambled (hashed) form that we can't read.",
      "Country: worked out from your internet connection. It decides which cash-out options you see and the currency your balance is shown in.",
      "Earnings: the surveys and offers you complete, your points, bonus codes and games. While you have a partner's page open on FlyDollar, we note which one it is and whether you go back early, to work out your rank.",
      "Cash-outs: the option you choose and the payment details you enter, such as a PayPal email or wallet address. For instant gift cards, which claim code you received.",
      "Messages: what you write in chat and to Support, the pictures and PDFs you send to Support, and when you last had the chat open.",
      "Internet connection: the IP address you use (for IPv6, the first half), kept for up to 90 days, and whether it belongs to a VPN, a home or a mobile network. We use this to find VPNs and second accounts.",
      "Sign-up quiz: if you don't pass, your email address and connection are kept for up to 30 days so we know when you can try again.",
      "Technical data: our hosting company handles your IP address and browser details to deliver the site and keep it secure.",
    ],
    "We don't ask for your bank card number. Your Virtual Game Card has a number and PIN that we make for you; the PIN is stored encrypted. Answers you give in a survey go to the survey partner, not to us.",
  ] },
  { title: "Why we use it", body: [
    [
      "To run your account, add your points and pay you",
      "To answer your messages",
      "To find fraud, extra accounts and abuse, and keep the site safe",
      "To keep the records we need for payments and the law",
    ],
    "When you sign up or log in, an automatic check can suspend your account if it finds a VPN or proxy, or another account on the same home connection. A person looks at it again if you write to Support.",
    "Where the law asks for a legal basis, we rely on our agreement with you, our legitimate interest in a safe and honest site, and our legal duties. We don't sell your personal information.",
  ] },
  { title: "What other people see", body: [
    "Chat shows your name, country flag, rank and messages. If you haven't given a name, chat shows the part of your email address before the @. Members who press your name in chat see your rank, the offers you completed, the points you earned, your active days and when you joined.",
    "You can hide your profile in your Profile. Other members then see only the first letter of your name in the Live line, and can't open your stats in chat. Your name still shows next to your own chat messages.",
    "The Live line shows members who earned points or were paid, with their name, the partner or payout option and the amount. If you haven't given a name, it shows a member number. People who aren't logged in see it without names.",
    "Other members never see your full email address, payment details, chargebacks, Support messages or files.",
  ] },
  { title: "Who we share it with", body: [
    [
      "Survey and offer partners: when you open a partner, we send it your member number so it can tell us what you completed. Some partners, such as CPX Research, also get your name and email address.",
      "proxycheck.io: we send it your IP address to learn whether it is a VPN or proxy.",
      "Payment providers: the details needed to send your cash-out.",
      "Hosting companies that run our site and database for us.",
      "Authorities, when the law requires it.",
    ],
    "Partners collect information themselves on their own pages, such as survey answers, device details and cookies. Their own privacy policies apply to that.",
    "These companies may be in other countries than you.",
  ] },
  { title: "Cookies", body: [
    "One cookie keeps you logged in for up to 30 days and is removed when you log out. If you don't pass the quiz when signing up, a second one keeps sign-up locked on your device until you can try again. We don't use advertising or analytics cookies. Partner pages can set their own cookies.",
  ] },
  { title: "How long we keep it", body: [
    "We keep your information while you have an account. If you ask us to delete your account, we remove your name, email address, messages, files, payment details and connections. Points and payments stay in our records without your name.",
  ] },
  { title: "Your choices and rights", body: [
    "You can ask us for a copy of your information, or to correct or delete it. Depending on where you live, you may also have the right to object to some uses, limit them, or complain to your data protection authority. Write to Support and we'll help.",
  ] },
  { title: "Security", body: [
    "We protect your information with encrypted connections and hashed passwords, and only the site team can open the admin area. No website can promise perfect security, so please use a password you don't use anywhere else.",
  ] },
  { title: "Age", body: ["FlyDollar is only for people aged 18 or over. If we learn that someone younger has an account, we'll close it."] },
  { title: "Changes", body: ["If we change this policy, we'll update this page and the date at the top."] },
  { title: "Contact", body: ["For any privacy question or request, log in and write to us under Support in the chat panel."] },
];

export default function Page() {
  return <Legal href="/privacy.cgi" updated="December 27, 2026" intro="This page explains what FlyDollar knows about you, why, and who else sees it." sections={SECTIONS} />;
}
