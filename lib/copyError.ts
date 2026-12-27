import { SITE_HOST, SITE_URL } from "./site";

/** The plain error page a copy shows. No files of ours are in it. */
export const errorPage = (title: string, text: string) => `<title>${title}</title><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><body style="margin:0;background:#0C131C;color:#E6ECF6;font:16px/1.5 Tahoma,Verdana,sans-serif"><div style="max-width:560px;margin:12vh auto 0;padding:0 20px"><h1 style="font-size:26px;margin:0 0 12px">${title}</h1><p>${text}</p><hr style="border:0;border-top:1px solid #4A5866;margin:20px 0"><p style="font-size:13px;color:#AFC0D8">The real site: <a style="color:#FFC876" href="${SITE_URL}">${SITE_HOST}</a></p></div>`;

/** Programs that download whole websites. Partners, link previews and search bots are not in it. */
export const COPIERS = /httrack|wget|curl\/|sitesucker|webcop(y|ier)|cyotek|teleport|webzip|offline ?explorer|webreaper|website ?(downloader|extractor|ripper)|web ?(downloader|ripper|stripper|sucker)|sitesnagger|getleft|saveweb|scrapy|python-(requests|urllib)|monolith/i;

/**
 * Small script at the very top of every page. On a saved copy (a file) or on someone else's address it writes the error
 * page and cuts off the rest, so nothing of the site shows and nobody can log in there. It runs without any other file.
 * Allowed: our address, our previews (vercel.app), test machines and Google Translate.
 */
const domains = [...new Set([SITE_HOST.replace(/^www\./, ""), "fdollar.site", "vercel.app", "localhost", "translate.goog"])];
export const guardScript = `(function(){var h=location.hostname.toLowerCase(),d=${JSON.stringify(domains)};if(/^https?:$/.test(location.protocol)&&(/^(127|10|192\\.168)\\./.test(h)||d.some(function(x){return h===x||h.slice(-x.length-1)==="."+x})))return;var w=/^https?:$/.test(location.protocol)?h.replace(/[^a-z0-9.-]/g,""):"a saved file";document.write(${JSON.stringify(errorPage("Error 403: this is not FlyDollar", "You are looking at a copy (<b>%w</b>). It was stopped. Don't log in or type your password here."))}.replace("%w",w)+"<plaintext hidden>")})()`.replace(/<(?=\/?script)/gi, "\\x3C");
