import { SITE_HOST, SITE_URL } from "./site";

/** The plain error page a copy shows. No files of ours are in it. */
export const errorPage = (title: string, text: string) => `<title>${title}</title><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><body style="margin:0;background:#0C131C;color:#E6ECF6;font:16px/1.5 Tahoma,Verdana,sans-serif"><div style="max-width:560px;margin:12vh auto 0;padding:0 20px"><h1 style="font-size:26px;margin:0 0 12px">${title}</h1><p>${text}</p><hr style="border:0;border-top:1px solid #4A5866;margin:20px 0"><p style="font-size:13px;color:#AFC0D8">The real site: <a style="color:#FFC876" href="${SITE_URL}">${SITE_HOST}</a></p></div>`;

/** Programs that download whole websites. Partners, link previews and search bots are not in it. */
export const COPIERS = /httrack|wget|curl\/|sitesucker|webcop(y|ier)|cyotek|teleport|webzip|offline ?explorer|webreaper|website ?(downloader|extractor|ripper)|web ?(downloader|ripper|stripper|sucker)|sitesnagger|getleft|saveweb|scrapy|python-(requests|urllib)|monolith/i;

/**
 * Two things at the very top of every page, so nobody can use or log in on a copy (a saved file, a copying app, someone else's address):
 * - `lockStyle` hides the page and shows an error text. It stays that way when a copying tool throws the scripts out.
 * - `guardScript` opens the lock on our own address. Anywhere else it writes the error page and cuts off the rest.
 * The lock is switched off without changing the page, so a saved page is always locked.
 * Our own test builds need LOCAL_TEST=1 to open on this machine; previews on vercel.app open by themselves.
 */
const own = [...new Set([SITE_HOST.replace(/^www\./, ""), "fdollar.site", "translate.goog"])];
if (process.env.VERCEL_ENV === "preview") own.push("vercel.app");
if (process.env.NODE_ENV !== "production" || process.env.LOCAL_TEST === "1") own.push("localhost", "127.0.0.1");

export const lockStyle = `body>*{display:none!important}body::before{content:"Error 403: this is not FlyDollar. This page is a copy, or scripts are switched off in your browser. The real site: ${SITE_HOST}";display:block;max-width:560px;margin:12vh auto;padding:0 20px;font:20px/1.5 Tahoma,Verdana,sans-serif;color:#E6ECF6}html,body{background:#0C131C!important}`;

export const guardScript = `(function(){var l=document.getElementById("fd-lock");if(l){l.disabled=true;if(l.sheet)l.sheet.disabled=true}var h=location.hostname.toLowerCase(),web=/^https?:$/.test(location.protocol);if(web&&${JSON.stringify(own)}.some(function(x){return h===x||h.slice(-x.length-1)==="."+x}))return;var w=web&&h!=="localhost"?h.replace(/[^a-z0-9.-]/g,""):"a saved file";document.write(${JSON.stringify(errorPage("Error 403: this is not FlyDollar", "You are looking at a copy (<b>%w</b>). It was stopped. Don't log in or type your password here."))}.replace("%w",w)+"<plaintext hidden>")})()`.replace(/<(?=\/?script)/gi, "\\x3C");
