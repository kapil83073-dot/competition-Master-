// Competition Master — free server (Cloudflare Workers / Pages _worker.js)
// Ask AI (Workers AI free allowance), exam/syllabus/suggestion bot
// (Cron Triggers on Workers; app khulne par ya check button se bhi),
// data Workers KV mein. Bindings chahiye: AI, CM_KV (ASSETS apne aap).
// Free limits (Dec 2026 docs): Workers AI 10,000 neurons/roz (khatm ho
// to jawab rukega, paisa nahi katega; reset roz subah 5:30 IST),
// Workers 100,000 request/roz, CPU 10ms/invocation, cron 5/account,
// KV 100,000 read + 1,000 write/roz, 1GB storage.

const GOOGLE_CLIENT_ID = "1001868508609-2kd9p4bqv8ej6mqt22cno035ekf0bt1m.apps.googleusercontent.com";
const ASK_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const BOT_MODEL = "@cf/qwen/qwen3-30b-a3b-fp8";
const FALLBACK_MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
// Final batch (2027-01-03 QA): Ask AI 18-23s lagta tha (bada model +
// 700 token). Roz ke sawal/photo-jawab tez model par, chhota jawab;
// bada model sirf lesson-translate aur fallback ke liye.
const FAST_MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
const VISION_MODEL = "@cf/moondream/moondream3.1-9B-A2B";
const VISION_FALLBACK_MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";
const ASK_DAILY_CAP = 450; // bot ke liye neurons bachakar
const ASK_IP_DAILY_CAP = 40;

const SEED_EXAM = {"calendar":[{"advt":"CEN 06/2026","dateLabel":"23–31 दिसंबर 2026 (23–31 Dec 2026)","group":"railway","highlight":false,"key":"cal-2026-12-23-rrb-ntpc-graduate-cbt1","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","startDate":"2026-12-23","status":"exam_done","tentative":true,"title":"रेलवे (RRB) NTPC स्नातक (Graduate) चरण (CBT)-1"},{"advt":"BSEH","dateLabel":"26–27 दिसंबर 2026 (26–27 Dec 2026)","group":"haryana","highlight":false,"key":"cal-2026-12-26-htet","section":"haryana","siteName":"bseh.org.in","siteUrl":"https://bseh.org.in","startDate":"2026-12-26","status":"exam_done","tentative":false,"title":"हरियाणा शिक्षक पात्रता परीक्षा (HTET) 2026"},{"advt":"IBPS CRP CSA-XVI","dateLabel":"27 दिसंबर 2026 (27 Dec 2026)","group":"banking","highlight":false,"key":"cal-2026-12-27-ibps-clerk-mains","section":"centre","siteName":"ibps.in","siteUrl":"https://www.ibps.in","startDate":"2026-12-27","status":"exam_done","tentative":false,"title":"IBPS लिपिक (Clerk) मुख्य परीक्षा (Mains)"},{"advt":"CEN 07/2026","dateLabel":"2–11 जनवरी 2027 (2–11 Jan 2027)","group":"railway","highlight":false,"key":"cal-2027-01-02-rrb-ntpc-ug-cbt1","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","startDate":"2027-01-02","status":"exam_running","tentative":true,"title":"रेलवे (RRB) NTPC पूर्व-स्नातक (Undergraduate) चरण (CBT)-1"},{"advt":"विज्ञापन (Advt) 15/2026","dateLabel":"8 जनवरी 2027 (8 Jan 2027)","group":"mp","highlight":true,"key":"cal-2027-01-08-mppsc-form-last","section":"state","siteName":"mppsc.mp.gov.in","siteUrl":"https://mppsc.mp.gov.in","startDate":"2027-01-08","status":"form_open","tentative":false,"title":"MPPSC राज्य सेवा परीक्षा (State Service Exam) 2027 आवेदन पत्र की अंतिम तिथि"},{"advt":"सूचना (Notice) PRPB-B-18/2026","dateLabel":"10 जनवरी 2027 (10 Jan 2027)","group":"up","highlight":true,"key":"cal-2027-01-10-up-police-form-last","section":"state","siteName":"uppbpb.gov.in","siteUrl":"https://uppbpb.gov.in","startDate":"2027-01-10","status":"form_open","tentative":false,"title":"उत्तर प्रदेश पुलिस कांस्टेबल (UP Police Constable) आवेदन पत्र की अंतिम तिथि"},{"advt":"UPSC वार्षिक कैलेंडर (Annual Calendar)","dateLabel":"13 जनवरी 2027 (13 Jan 2027)","group":"upsc","highlight":false,"key":"cal-2027-01-13-upsc-cse-2027-notice","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","startDate":"2027-01-13","status":"tentative","tentative":true,"title":"UPSC सिविल सेवा (Civil Services) 2027 की सूचना (Notice) आने की संभावित तिथि"},{"advt":"विज्ञापन (Advt) 04/2026","dateLabel":"16 जनवरी 2027 (16 Jan 2027)","group":"haryana","highlight":false,"key":"cal-2027-01-16-je-horticulture","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-01-16","status":"tentative","tentative":true,"title":"कनिष्ठ अभियंता (Junior Engineer) — बागवानी (Horticulture)"},{"advt":"विज्ञापन (Advt) 09/2026","dateLabel":"16–18 जनवरी 2027 (16–18 Jan 2027)","group":"rajasthan","highlight":false,"key":"cal-2027-01-16-rssb-cet","section":"state","siteName":"rssb.rajasthan.gov.in","siteUrl":"https://rssb.rajasthan.gov.in","startDate":"2027-01-16","status":"exam_soon","tentative":false,"title":"RSSB सामान्य पात्रता परीक्षा (CET) स्नातक स्तर (Graduation Level)"},{"advt":null,"dateLabel":"17 जनवरी 2027 (17 Jan 2027)","group":"haryana","highlight":false,"key":"cal-2027-01-17-staff-nurse","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-01-17","status":"tentative","tentative":true,"title":"स्टाफ़ नर्स व सिस्टर ट्यूटर (Staff Nurse & Sister Tutor)"},{"advt":"BPSC","dateLabel":"17 जनवरी 2027 (17 Jan 2027)","group":"bihar","highlight":false,"key":"cal-2027-01-17-bpsc-72-prelims","section":"state","siteName":"bpsc.bihar.gov.in","siteUrl":"https://bpsc.bihar.gov.in","startDate":"2027-01-17","status":"exam_soon","tentative":false,"title":"BPSC 72वीं संयुक्त प्रतियोगिता परीक्षा (CCE) प्रारंभिक परीक्षा (Prelims)"},{"advt":null,"dateLabel":"23 जनवरी 2027 (23 Jan 2027)","group":"haryana","highlight":false,"key":"cal-2027-01-23-je-civil","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-01-23","status":"tentative","tentative":true,"title":"कनिष्ठ अभियंता (Junior Engineer) — सिविल (Civil)"},{"advt":null,"dateLabel":"24 जनवरी 2027 (24 Jan 2027)","group":"haryana","highlight":false,"key":"cal-2027-01-24-mphw","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-01-24","status":"tentative","tentative":true,"title":"बहुउद्देशीय स्वास्थ्य कार्यकर्ता (MPHW) — महिला/पुरुष (Female/Male)"},{"advt":"विज्ञापन (Advt) 12/2024","dateLabel":"30 जनवरी 2027 (30 Jan 2027)","group":"haryana","highlight":false,"key":"cal-2027-01-30-tgt-physical","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-01-30","status":"tentative","tentative":true,"title":"प्रशिक्षित स्नातक शिक्षक (TGT) — शारीरिक शिक्षा (Physical Education, खेल (Sports))"},{"advt":"RSSB","dateLabel":"3–5 फ़रवरी 2027 (3–5 Feb 2027)","group":"rajasthan","highlight":false,"key":"cal-2027-02-03-rssb-je","section":"state","siteName":"rssb.rajasthan.gov.in","siteUrl":"https://rssb.rajasthan.gov.in","startDate":"2027-02-03","status":"tentative","tentative":true,"title":"RSSB कनिष्ठ अभियंता (Junior Engineer) परीक्षा"},{"advt":"विज्ञापन (Advt) 05/2026","dateLabel":"5–7 फ़रवरी 2027 (5–7 Feb 2027)","group":"haryana","highlight":true,"key":"cal-2027-02-05-cet-group-d","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-02-05","status":"tentative","tentative":true,"title":"सामान्य पात्रता परीक्षा (CET) समूह (Group) D — चरण (Phase) 1"},{"advt":"विज्ञापन (Advt) 15/2026","dateLabel":"7 फ़रवरी 2027 (7 Feb 2027)","group":"mp","highlight":false,"key":"cal-2027-02-07-mppsc-prelims","section":"state","siteName":"mppsc.mp.gov.in","siteUrl":"https://mppsc.mp.gov.in","startDate":"2027-02-07","status":"exam_soon","tentative":false,"title":"MPPSC राज्य सेवा परीक्षा (State Service Exam) 2027 प्रारंभिक परीक्षा (Prelims)"},{"advt":null,"dateLabel":"13–28 फ़रवरी 2027 (13–28 Feb 2027)","group":"haryana","highlight":false,"key":"cal-2027-02-13-technical","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-02-13","status":"tentative","tentative":true,"title":"रेडियोग्राफ़र / मैकेनिक / ड्राफ़्ट्समैन / फ़िटर (Radiographer / Mechanics / Draftsman / Fitter) आदि"},{"advt":null,"dateLabel":"1–20 मार्च 2027 (1–20 Mar 2027)","group":"haryana","highlight":false,"key":"cal-2027-03-01-steno-skill","section":"haryana","siteName":"hssc.gov.in","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","startDate":"2027-03-01","status":"tentative","tentative":true,"title":"स्टेनो टाइपिस्ट / कनिष्ठ आशुलिपिक (JSS) / आशुलिपिक (Steno Typist / Stenographer) कौशल परीक्षा (Skill Tests)"},{"advt":"विज्ञापन (Advt) 26-Exam/2026","dateLabel":"7 मार्च 2027 (7 Mar 2027)","group":"up","highlight":false,"key":"cal-2027-03-07-upsssc-inter-level","section":"state","siteName":"upsssc.gov.in","siteUrl":"https://upsssc.gov.in","startDate":"2027-03-07","status":"exam_soon","tentative":false,"title":"UPSSSC इंटर स्तर मुख्य परीक्षा (Inter Level Main Exam)"},{"advt":"सूचना (Notice) 03/2027 और 04/2027","dateLabel":"11 अप्रैल 2027 (11 Apr 2027)","group":"upsc","highlight":false,"key":"cal-2027-04-11-nda-cds-1-2027","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","startDate":"2027-04-11","status":"exam_soon","tentative":false,"title":"UPSC NDA I 2027 और CDS I 2027 लिखित परीक्षा"},{"advt":"RPSC","dateLabel":"1–2 मई 2027 (1–2 May 2027)","group":"rajasthan","highlight":false,"key":"cal-2027-05-01-rpsc-ras-mains","section":"state","siteName":"rpsc.rajasthan.gov.in","siteUrl":"https://rpsc.rajasthan.gov.in","startDate":"2027-05-01","status":"tentative","tentative":true,"title":"RPSC राजस्थान प्रशासनिक सेवा (RAS) मुख्य परीक्षा (Mains)"},{"advt":"UPSC वार्षिक कैलेंडर (Annual Calendar)","dateLabel":"23 मई 2027 (23 May 2027)","group":"upsc","highlight":false,"key":"cal-2027-05-23-upsc-cse-2027-prelims","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","startDate":"2027-05-23","status":"tentative","tentative":true,"title":"UPSC सिविल सेवा (Civil Services) 2027 प्रारंभिक परीक्षा (Prelims)"}],"lastCheckedAt":"2026-12-26T09:59:55.820Z","notices":[{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 05/2026","exam":"संभावित तिथि (Tentative) — 5–7 फ़रवरी 2027 (5–7 Feb 2027)।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":true,"key":"hssc-cet-group-d-05-2026","notice":"HSSC के संभावित कार्यक्रम (Tentative Schedule) में परीक्षा तिथि घोषित है।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","status":"form_closed","title":"सामान्य पात्रता परीक्षा (CET) समूह (Group) D — चरण (Phase) 1"},{"admitCard":"शारीरिक जाँच परीक्षा (PST) का प्रवेश पत्र आ गया है — hssc.gov.in पर दिए भर्ती पोर्टल (Portal) से डाउनलोड (Download) करो","advt":"विज्ञापन संख्या (Advt. No.) 01/2026","exam":"शारीरिक माप परीक्षा (PMT) 18–28 दिसंबर 2026 (18–28 Dec 2026) हो गई, परिणाम 29 दिसंबर 2026 (29 Dec 2026) आ गया (पुरुष कांस्टेबल); शारीरिक जाँच परीक्षा (PST) 1–7 जनवरी 2027 (1–7 Jan 2027) चल रही है — अपनी तिथि/बैच (Batch) पंजीकरण संख्या (Registration Number) से देखो; महिला कांस्टेबल की तिथि अलग से आएगी; लिखित परीक्षा (Knowledge Test) की तिथि अभी नहीं आई","formLast":"आवेदन चरण समाप्त, चयन प्रक्रिया चालू है।","group":"haryana","highlight":true,"key":"hssc-police-constable-01-2026","notice":"पुरुष कांस्टेबल शारीरिक माप परीक्षा (PMT) का परिणाम 29 दिसंबर 2026 (29 Dec 2026) आ गया; शारीरिक जाँच परीक्षा (PST) 1–7 जनवरी 2027 (1–7 Jan 2027) चल रही है।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-9d7a26790033/publicNotice","status":"exam_running","title":"हरियाणा पुलिस कांस्टेबल (Haryana Police Constable)"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 04/2026","exam":"संभावित तिथि (Tentative) — JE बागवानी 16 जनवरी, स्टाफ़ नर्स 17 जनवरी, JE सिविल 23 जनवरी, MPHW 24 जनवरी, रेडियोग्राफ़र 13 फ़रवरी 2027 (16, 17, 23, 24 Jan, 13 Feb 2027)।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":false,"key":"hssc-group-c-04-2026","notice":"लिखित परीक्षा का संभावित कार्यक्रम (Tentative Schedule) 1 दिसंबर 2026 (1 Dec 2026) को जारी हुआ।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","status":"form_closed","title":"समूह (Group) C — स्टाफ़ नर्स (Staff Nurse), बहुउद्देशीय स्वास्थ्य कार्यकर्ता (MPHW), कनिष्ठ अभियंता (JE), रेडियोग्राफ़र (Radiographer) आदि"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 02/2026","exam":"संभावित तिथि (Tentative) — मैकेनिक आदि 14 फ़रवरी, सहायक ड्राफ़्ट्समैन सिविल 20 फ़रवरी, ड्राफ़्ट्समैन/ट्रेसर 21 फ़रवरी, फ़िटर आदि 28 फ़रवरी 2027 (14, 20, 21, 28 Feb 2027)।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":false,"key":"hssc-group-c-02-2026","notice":"तकनीकी पदों का संभावित कार्यक्रम (Tentative Schedule) जारी है।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","status":"form_closed","title":"समूह (Group) C — मैकेनिक (Mechanic), ड्राफ़्ट्समैन (Draftsman), फ़िटर (Fitter) आदि (तकनीकी पद)"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 03/2026","exam":"संभावित तिथि (Tentative) — 1–20 मार्च 2027 (1–20 Mar 2027) के बीच कौशल परीक्षण।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":false,"key":"hssc-steno-03-2026","notice":"कौशल परीक्षण (Skill Tests) का संभावित कार्यक्रम जारी है।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","status":"form_closed","title":"स्टेनो टाइपिस्ट / आशुलिपिक (Steno Typist / Stenographer) (कौशल परीक्षा)"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 06/2026","exam":"परीक्षा तिथि घोषित नहीं मिली।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":false,"key":"hssc-jail-warder-06-2026","notice":"संभावित कार्यक्रम में यह विज्ञापन शामिल नहीं है; परीक्षा तिथि घोषित नहीं मिली।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/","status":"form_closed","title":"जेल वार्डर, मैट्रन, सहायक अधीक्षक जेल (Jail Warder, Matron, Assistant Superintendent Jail)"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":"विज्ञापन संख्या (Advt. No.) 12/2024","exam":"संभावित तिथि (Tentative) — 30 जनवरी 2027 (30 Jan 2027)।","formLast":"आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।","group":"haryana","highlight":false,"key":"hssc-tgt-physical-12-2024","notice":"शेष हरियाणा व मेवात, पुरुष व महिला, खेल (Sports) श्रेणी।","section":"haryana","siteName":"हरियाणा कर्मचारी चयन आयोग (HSSC)","siteUrl":"https://hssc.gov.in/file/ac1f23cd-a1e2-1e66-81a2-331c4689001f/publicNotice","status":"form_closed","title":"प्रशिक्षित स्नातक शिक्षक (TGT) शारीरिक शिक्षा (Physical Education, खेल कोटा)"},{"admitCard":"परीक्षा हो गई — प्रवेश पत्र का समय खत्म हो गया है","advt":null,"exam":"परीक्षा 26–27 दिसंबर 2026 (26–27 Dec 2026) हो गई; प्रारंभिक उत्तर कुंजी (Draft Answer Key) 27 दिसंबर 2026 को आ गई, आपत्ति (Objection) 28–30 दिसंबर 2026 तक थी (अब बंद है); परिणाम (Result) की तिथि अभी घोषित नहीं हुई — bseh.org.in देखते रहो","formLast":"आवेदन चरण समाप्त, परीक्षा हो गई है।","group":"haryana","highlight":true,"key":"bseh-htet-2026","notice":"परीक्षा 26–27 दिसंबर 2026 (26–27 Dec 2026) हो गई; प्रारंभिक उत्तर कुंजी (Draft Answer Key) आ गई है, परिणाम (Result) का इंतज़ार है।","section":"haryana","siteName":"हरियाणा विद्यालय शिक्षा बोर्ड, भिवानी (BSEH)","siteUrl":"https://bseh.org.in/uploads/files/b15973f37f27f95289237266da1a1898.pdf","status":"exam_done","title":"हरियाणा शिक्षक पात्रता परीक्षा (HTET) 2026"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।","advt":null,"exam":"10 जनवरी 2027 (10 Jan 2027)।","formLast":"26 दिसंबर 2026 (26 Dec 2026) तक था (आवेदन पत्र बंद हो चुका है)","group":"haryana","highlight":true,"key":"bseh-special-htet-jan-2027","notice":"सेवारत सरकारी शिक्षकों के लिए; 24 दिसंबर 2026 (24 Dec 2026) की प्रेस नोट से आवेदन तिथि बढ़ी।","section":"haryana","siteName":"हरियाणा विद्यालय शिक्षा बोर्ड, भिवानी (BSEH)","siteUrl":"https://bseh.org.in/uploads/files/c6d7f04263f6ea58661d4a2fc2f97f22.pdf","status":"exam_soon","title":"विशेष हरियाणा शिक्षक पात्रता परीक्षा (Special HTET) जनवरी 2027 — केवल सेवारत सरकारी शिक्षकों के लिए"},{"admitCard":"चरण (Tier)-1 का आ चुका था; चरण (Tier)-2 का परिणाम (Result) के बाद ssc.gov.in पर आएगा","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"चरण (Tier)-1 हो गया (30 सितंबर – 28 अक्टूबर 2026 (30 Sep – 28 Oct 2026)); चरण (Tier)-2 की तिथि अभी घोषित नहीं हुई — आधिकारिक वेबसाइट पर देखो","formLast":"25 जून 2026 (25 June 2026) (आवेदन पत्र बंद हो चुका है)","group":"ssc","highlight":false,"key":"ssc-cgl-2026","notice":"21 मई 2026 (21 May 2026) को आया था","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"form_closed","title":"SSC CGL 2026"},{"admitCard":"वर्तमान चरण के लिए आधिकारिक साइट देखें।","advt":null,"exam":"परिणाम (Result) जारी — विवरण आधिकारिक साइट पर देखें।","formLast":"आवेदन बंद है।","group":"haryana","highlight":false,"key":"hpsc-hcs-2026","notice":"परिणाम (Result) विवरण आधिकारिक साइट पर देखें।","section":"haryana","siteName":"हरियाणा लोक सेवा आयोग (HPSC)","siteUrl":"https://hpsc.gov.in/","status":"result_out","title":"हरियाणा सिविल सेवा (HCS) और संबद्ध सेवा (Allied Services) 2026"},{"admitCard":"चरण (Tier)-1 का आ चुका था; चरण (Tier)-2 का परिणाम (Result) के बाद ssc.gov.in पर आएगा","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"चरण (Tier)-1: 3–31 दिसंबर 2026 (3–31 Dec 2026) हो गया; परिणाम (Result) की तिथि अभी घोषित नहीं हुई — ssc.gov.in देखते रहो","formLast":"7 अक्टूबर 2026 (7 Oct 2026) (आवेदन पत्र बंद हो चुका है)","group":"ssc","highlight":false,"key":"ssc-chsl-2026","notice":"7 सितंबर 2026 (7 Sep 2026) को आया था","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"exam_done","title":"SSC CHSL 2026 (10+2)"},{"admitCard":"प्रवेश पत्र (Admit Card) की घोषणा सत्यापित नहीं हुई।","advt":"विज्ञापन संख्या (Advt. No.) 25/2026","exam":"परीक्षा तिथि आधिकारिक साइट पर देखें।","formLast":"आवेदन बंद है।","group":"haryana","highlight":false,"key":"hpsc-fso-25-2026","notice":"विवरण आधिकारिक साइट पर देखें।","section":"haryana","siteName":"हरियाणा लोक सेवा आयोग (HPSC)","siteUrl":"https://hpsc.gov.in/","status":"form_closed","title":"खाद्य सुरक्षा अधिकारी (Food Safety Officer)"},{"admitCard":"शारीरिक परीक्षा (PET/PST) का प्रवेश पत्र CRPF की ओर से 12 नवंबर 2026 (12 Nov 2026) से आया था; चिकित्सा परीक्षा (DME/DV) का अभी नहीं आया","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"कंप्यूटर परीक्षा (CBE) 27 अप्रैल – 30 मई 2026 (27 Apr – 30 May 2026) हो गई, परिणाम 12 अक्टूबर 2026 (12 Oct 2026) आया; शारीरिक परीक्षा (PET/PST) 20 नवंबर 2026 (20 Nov 2026) से हुई, उसका परिणाम 24 दिसंबर 2026 (24 Dec 2026) के आसपास आया; चिकित्सा परीक्षा (DME/DV) की तिथि अभी घोषित नहीं हुई","formLast":"31 दिसंबर 2025 (31 Dec 2025) (आवेदन पत्र बंद हो चुका है); 2027 के आवेदन की तिथि अभी घोषित नहीं हुई","group":"ssc","highlight":false,"key":"ssc-gd-constable-2026","notice":"2026 की सूचना 1 दिसंबर 2025 (1 Dec 2025) को आई थी; 2027 की नई सूचना अभी नहीं आई है","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"exam_running","title":"SSC GD कांस्टेबल (Constable) 2026 — BSF, CISF, CRPF, SSB, ITBP, असम राइफ़ल्स (Assam Rifles)"},{"admitCard":"कंप्यूटर परीक्षा और हवलदार शारीरिक परीक्षा के प्रवेश पत्र आ चुके थे","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"कंप्यूटर परीक्षा (CBE) 4–20 फ़रवरी 2026 (4–20 Feb 2026) और हवलदार शारीरिक परीक्षा (PET/PST) 24–31 अगस्त 2026 (24–31 Aug 2026) हो गई; नई भर्ती की सूचना का इंतज़ार करो — ssc.gov.in देखते रहो","formLast":"24 जुलाई 2025 (24 July 2025) (आवेदन पत्र बंद हो चुका है); नई भर्ती की तिथि अभी घोषित नहीं हुई","group":"ssc","highlight":false,"key":"ssc-mts-2025","notice":"ताज़ा सूचना 26 जून 2025 (26 June 2025) को आई थी; 2026 की नई सूचना अभी नहीं आई है","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"exam_done","title":"SSC MTS और हवलदार (Havaldar)"},{"admitCard":"कंप्यूटर परीक्षा का प्रवेश पत्र आ चुका था; कौशल परीक्षा (Skill Test) का अभी नहीं आया","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"कंप्यूटर परीक्षा (CBE) 9–12 और 15 सितंबर 2026 (9–12 & 15 Sep 2026) हो गई, परिणाम 23 दिसंबर 2026 (23 Dec 2026) आया; कौशल परीक्षा (Skill Test) की तिथि अभी घोषित नहीं हुई","formLast":"15 मई 2026 (15 May 2026) (आवेदन पत्र बंद हो चुका है)","group":"ssc","highlight":false,"key":"ssc-stenographer-2026","notice":"24 अप्रैल 2026 (24 Apr 2026) को आया था","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"result_out","title":"SSC आशुलिपिक (Stenographer) श्रेणी (Grade) C और D 2026"},{"admitCard":"प्रारंभिक (Prelims), मुख्य (Mains) और साक्षात्कार (Interview) के प्रवेश पत्र आ चुके हैं","advt":"संघ लोक सेवा आयोग (UPSC), सूचना (Notice) 05/2026-CSE","exam":"प्रारंभिक परीक्षा 24 मई 2026 (24 May 2026) और मुख्य परीक्षा अगस्त 2026 (Aug 2026) हो गई; साक्षात्कार (Personality Test) 7 दिसंबर 2026 – 12 फ़रवरी 2027 (7 Dec 2026 – 12 Feb 2027) चल रहा है; 2027 की प्रारंभिक परीक्षा संभावित तिथि (Tentative) 23 मई 2027 (23 May 2027) है","formLast":"27 फ़रवरी 2026 (27 Feb 2026) (बढ़ाई गई तिथि, अब बंद है); 2027 के आवेदन की संभावित अंतिम तिथि (Tentative) 2 फ़रवरी 2027 (2 Feb 2027) है","group":"upsc","highlight":false,"key":"upsc-cse-2026","notice":"4 फ़रवरी 2026 (4 Feb 2026) को आया था; 2027 की सूचना संभावित तिथि (Tentative) 13 जनवरी 2027 (13 Jan 2027) को आएगी","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","status":"exam_running","title":"UPSC सिविल सेवा परीक्षा (Civil Services — IAS/IPS/IFS) 2026"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले upsc.gov.in पर आएगा","advt":"संघ लोक सेवा आयोग (UPSC), सूचना (Notice) 04/2027","exam":"लिखित परीक्षा 11 अप्रैल 2027 (11 Apr 2027) को होगी","formLast":"22 दिसंबर 2026 (22 Dec 2026), बढ़ाकर 24 दिसंबर 2026 (24 Dec 2026) शाम 6 बजे तक (अब बंद है)","group":"upsc","highlight":false,"key":"upsc-cds-1-2027","notice":"2 दिसंबर 2026 (2 Dec 2026) को आया था","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","status":"form_closed","title":"UPSC संयुक्त रक्षा सेवा (CDS) I 2027 — IMA, OTA, नौसेना (Naval), वायुसेना (Air Force) अकादमी"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले upsc.gov.in पर आएगा","advt":"संघ लोक सेवा आयोग (UPSC), सूचना (Notice) 03/2027","exam":"लिखित परीक्षा 11 अप्रैल 2027 (11 Apr 2027) को होगी","formLast":"बढ़ाकर 24 दिसंबर 2026 (24 Dec 2026) शाम 6 बजे तक (अब बंद है)","group":"upsc","highlight":false,"key":"upsc-nda-1-2027","notice":"2 दिसंबर 2026 (2 Dec 2026) को आया था","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","status":"form_closed","title":"UPSC NDA और नौसेना अकादमी (Naval Academy) I 2027"},{"admitCard":"आ गया है — परीक्षा शहर की पर्ची (City Slip) 12 दिसंबर 2026 (12 Dec 2026) से और प्रवेश पत्र (E-Call Letter) 19 दिसंबर 2026 (19 Dec 2026) से rrbapply.gov.in पर है","advt":"रेलवे भर्ती बोर्ड (RRB), CEN 06/2026","exam":"चरण (CBT)-1: 23–31 दिसंबर 2026 (23–31 Dec 2026) हो गया; परिणाम (Result) की तिथि अभी घोषित नहीं हुई — आधिकारिक वेबसाइट देखते रहो","formLast":"6 नवंबर 2026 (6 Nov 2026), बढ़ाकर 8 नवंबर 2026 (8 Nov 2026) (अब बंद है)","group":"railway","highlight":false,"key":"rrb-ntpc-graduate-2026","notice":"7 अक्टूबर 2026 (7 Oct 2026) को आया था","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","status":"exam_done","title":"रेलवे (RRB) NTPC स्नातक (Graduate) पद"},{"admitCard":"परीक्षा शहर की पर्ची (City Slip) 25 दिसंबर 2026 (25 Dec 2026) से आ रही है; प्रवेश पत्र (E-Call Letter) परीक्षा से कुछ दिन पहले आएगा","advt":"रेलवे भर्ती बोर्ड (RRB), CEN 07/2026","exam":"चरण (CBT)-1: 2, 4, 5, 6, 7, 8, 9, 11 जनवरी 2027 (2–11 Jan 2027) (संभावित तिथियाँ — Tentative)","formLast":"13 नवंबर 2026 (13 Nov 2026), बढ़ाकर 15 नवंबर 2026 (15 Nov 2026) (अब बंद है)","group":"railway","highlight":false,"key":"rrb-ntpc-undergraduate-2026","notice":"14 अक्टूबर 2026 (14 Oct 2026) को आया था","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","status":"admit_card","title":"रेलवे (RRB) NTPC पूर्व-स्नातक (Undergraduate, 12वीं) पद"},{"admitCard":"कंप्यूटर परीक्षा का प्रवेश पत्र आ चुका था; शारीरिक परीक्षा (PET) का अभी नहीं आया","advt":"रेलवे भर्ती बोर्ड (RRB), CEN 09/2025","exam":"कंप्यूटर परीक्षा (CBT) 3–25 अगस्त 2026 (3–25 Aug 2026) हो गई, परिणाम और शारीरिक परीक्षा की सूची 12–13 नवंबर 2026 (12–13 Nov 2026) आई; शारीरिक परीक्षा (PET), दस्तावेज़ जाँच (DV) और चिकित्सा परीक्षा की तिथि अभी घोषित नहीं हुई","formLast":"9 मार्च 2026 (9 Mar 2026) (बढ़ाई गई तिथि, अब बंद है)","group":"railway","highlight":false,"key":"rrb-group-d-2025","notice":"30 जनवरी 2026 (30 Jan 2026) को आया था","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","status":"result_out","title":"रेलवे (RRB) समूह (Group) D — स्तर (Level) 1 पद"},{"admitCard":"चरण (CBT)-1 का प्रवेश पत्र आ चुका था","advt":"रेलवे भर्ती बोर्ड (RRB), CEN 01/2026","exam":"चरण (CBT)-1: 3–5 नवंबर 2026 (3–5 Nov 2026) हो गया; परिणाम और चरण (CBT)-2 की तिथि अभी घोषित नहीं हुई","formLast":"14 जून 2026 (14 June 2026) (आवेदन पत्र बंद हो चुका है)","group":"railway","highlight":false,"key":"rrb-alp-2026","notice":"14 मई 2026 (14 May 2026) को आया था","section":"centre","siteName":"rrbapply.gov.in","siteUrl":"https://www.rrbapply.gov.in","status":"exam_done","title":"रेलवे (RRB) सहायक लोको पायलट (ALP)"},{"admitCard":"कंप्यूटर परीक्षा का प्रवेश पत्र आ चुका था","advt":"रेलवे भर्ती बोर्ड (RRB), CEN 02/2026","exam":"कंप्यूटर परीक्षा (CBT) 6–9 अक्टूबर 2026 (6–9 Oct 2026) हो गई; परिणाम और दस्तावेज़ जाँच (DV) की तिथि अभी घोषित नहीं हुई","formLast":"29 जुलाई 2026 (29 July 2026) (आवेदन पत्र बंद हो चुका है)","group":"railway","highlight":false,"key":"rrb-technician-2026","notice":"30 जून 2026 (30 June 2026) को आया था","section":"centre","siteName":"rrb.indianrailways.gov.in","siteUrl":"https://rrb.indianrailways.gov.in","status":"exam_done","title":"रेलवे (RRB) तकनीशियन (Technician)"},{"admitCard":"प्रारंभिक (Prelims), मुख्य (Mains) और साक्षात्कार (Interview) के प्रवेश पत्र आ चुके थे","advt":"IBPS CRP PO/MT-XVI","exam":"प्रारंभिक परीक्षा 22–23 अगस्त 2026 (22–23 Aug 2026), मुख्य परीक्षा 4 अक्टूबर 2026 (4 Oct 2026) और साक्षात्कार 8–19 दिसंबर 2026 (8–19 Dec 2026) हो गए; बैंक आवंटन (Allotment) जनवरी 2027 (Jan 2027) में संभावित (Tentative) है","formLast":"21 जुलाई 2026 (21 July 2026), बढ़ाकर 26 जुलाई 2026 (26 July 2026) (अब बंद है)","group":"banking","highlight":false,"key":"ibps-po-2026","notice":"1 जुलाई 2026 (1 July 2026) को आया था","section":"centre","siteName":"ibps.in","siteUrl":"https://www.ibps.in","status":"exam_done","title":"IBPS परिवीक्षाधीन अधिकारी (Probationary Officer — PO)"},{"admitCard":"मुख्य परीक्षा (Mains) का प्रवेश पत्र आ गया है — 19 दिसंबर 2026 (19 Dec 2026) से 27 दिसंबर 2026 (27 Dec 2026) तक ibps.in से डाउनलोड (Download) करो","advt":"IBPS CRP CSA-XVI","exam":"प्रारंभिक परीक्षा (Prelims) 10–11 अक्टूबर 2026 (10–11 Oct 2026) हो गई, परिणाम 17 दिसंबर 2026 (17 Dec 2026) आया; मुख्य परीक्षा (Mains) 27 दिसंबर 2026 (27 Dec 2026) को है","formLast":"21 अगस्त 2026 (21 Aug 2026), बढ़ाकर 28 अगस्त 2026 (28 Aug 2026) (अब बंद है)","group":"banking","highlight":false,"key":"ibps-clerk-2026","notice":"1 अगस्त 2026 (1 Aug 2026) को आया था","section":"centre","siteName":"ibps.in","siteUrl":"https://www.ibps.in","status":"exam_soon","title":"IBPS लिपिक (Clerk / Customer Service Associate)"},{"admitCard":"प्रारंभिक (Prelims), मुख्य (Mains) और साक्षात्कार (Interview) के प्रवेश पत्र आ चुके हैं","advt":"भारतीय स्टेट बैंक (State Bank of India)","exam":"प्रारंभिक परीक्षा 1–2 अगस्त 2026 (1–2 Aug 2026) और मुख्य परीक्षा 12 सितंबर 2026 (12 Sep 2026) हो गई; समूह चर्चा और साक्षात्कार (GE/Interview) 1 दिसंबर 2026 (1 Dec 2026) से चल रहे हैं; अंतिम परिणाम अभी नहीं आया","formLast":"8 जुलाई 2026 (8 July 2026) (आवेदन पत्र बंद हो चुका है)","group":"banking","highlight":false,"key":"sbi-po-2026","notice":"18 जून 2026 (18 June 2026) को आया था","section":"centre","siteName":"sbi.bank.in","siteUrl":"https://sbi.bank.in","status":"exam_running","title":"SBI परिवीक्षाधीन अधिकारी (Probationary Officer — PO) 2026"},{"admitCard":"प्रारंभिक (Prelims) और मुख्य (Mains) परीक्षा के प्रवेश पत्र आ चुके थे","advt":"भारतीय स्टेट बैंक (State Bank of India), CRPD/CR/2026-27/17","exam":"प्रारंभिक परीक्षा 26–27 सितंबर 2026 (26–27 Sep 2026) और मुख्य परीक्षा 26–27 नवंबर 2026 (26–27 Nov 2026) हो गई; अंतिम परिणाम की तिथि अभी घोषित नहीं हुई","formLast":"31 अगस्त 2026 (31 Aug 2026) (आवेदन पत्र बंद हो चुका है)","group":"banking","highlight":false,"key":"sbi-clerk-2026","notice":"11 अगस्त 2026 (11 Aug 2026) को आया था","section":"centre","siteName":"sbi.bank.in","siteUrl":"https://sbi.bank.in","status":"exam_done","title":"SBI लिपिक (Clerk / Junior Associate) 2026"},{"admitCard":"चरण (Phase) I और II के प्रवेश पत्र आ चुके थे","advt":"भारतीय रिज़र्व बैंक (Reserve Bank of India)","exam":"चरण I: 13–14 जून 2026 (13–14 June 2026), चरण II: 25–26 जुलाई 2026 (25–26 July 2026) हो गया; अंतिम परिणाम 15 अक्टूबर 2026 (15 Oct 2026) आ गया है","formLast":"20 मई 2026 (20 May 2026) (आवेदन पत्र बंद हो चुका है)","group":"banking","highlight":false,"key":"rbi-grade-b-2026","notice":"29 अप्रैल 2026 (29 Apr 2026) को आया था; नई भर्ती की सूचना अभी नहीं आई है","section":"centre","siteName":"rbi.org.in","siteUrl":"https://www.rbi.org.in","status":"result_out","title":"RBI अधिकारी श्रेणी (Grade) B"},{"admitCard":"प्रारंभिक (Prelims) और मुख्य (Mains) परीक्षा के प्रवेश पत्र आ चुके थे","advt":"भारतीय रिज़र्व बैंक (Reserve Bank of India)","exam":"प्रारंभिक परीक्षा अप्रैल 2026 (Apr 2026) और मुख्य परीक्षा 7 जून 2026 (7 June 2026) हो गई; भाषा परीक्षा (LPT) की सूची 24 सितंबर 2026 (24 Sep 2026) आई; अंतिम परिणाम की तिथि अभी घोषित नहीं हुई","formLast":"8 मार्च 2026 (8 Mar 2026), बढ़ाकर 10 मार्च 2026 (10 Mar 2026) (अब बंद है)","group":"banking","highlight":false,"key":"rbi-assistant-2025","notice":"16 फ़रवरी 2026 (16 Feb 2026) को आया था; नई भर्ती की सूचना अभी नहीं आई है","section":"centre","siteName":"rbi.org.in","siteUrl":"https://www.rbi.org.in","status":"exam_done","title":"RBI सहायक (Assistant)"},{"admitCard":"ऑनलाइन परीक्षा (CEE) का प्रवेश पत्र आ चुका था","advt":"भर्ती वर्ष (Recruiting Year) 2027","exam":"ऑनलाइन परीक्षा (CEE) 1–12 जून 2026 (1–12 June 2026) हो गई, परिणाम 12 जुलाई 2026 (12 July 2026) से आया; अंतिम मेरिट सूची (Merit List) भर्ती कार्यालय (ARO) के हिसाब से नवंबर–दिसंबर 2026 (Nov–Dec 2026) में आई","formLast":"1 अप्रैल 2026 (1 Apr 2026), बढ़ाकर 10 अप्रैल 2026 (10 Apr 2026) (अब बंद है)","group":"defence","highlight":false,"key":"agniveer-army-2027","notice":"पंजीकरण (Registration) 13 फ़रवरी 2026 (13 Feb 2026) से शुरू हुआ था","section":"centre","siteName":"joinindianarmy.nic.in","siteUrl":"https://joinindianarmy.nic.in","status":"exam_done","title":"अग्निवीर (Agniveer) — भारतीय सेना (Indian Army)"},{"admitCard":"प्रवेश पत्र आ चुके थे; 01/2027 बैच के नियुक्ति पत्र (Joining Letter) 22 दिसंबर 2026 (22 Dec 2026) से आए हैं","advt":"01 और 02/2027 बैच (Batch)","exam":"कंप्यूटर परीक्षा (INET) 13–15 मई 2026 (13–15 May 2026) हो गई, परिणाम 17 सितंबर 2026 (17 Sep 2026) आया; चरण (Stage) II अक्टूबर 2026 (Oct 2026) में हुआ","formLast":"6 अप्रैल 2026 (6 Apr 2026) (आवेदन पत्र बंद हो चुका है)","group":"defence","highlight":false,"key":"agniveer-navy-2027","notice":"10 मार्च 2026 (10 Mar 2026) को आया था","section":"centre","siteName":"joinindiannavy.gov.in","siteUrl":"https://www.joinindiannavy.gov.in","status":"result_out","title":"अग्निवीर (Agniveer) — भारतीय नौसेना (Indian Navy) SSR/MR"},{"admitCard":"चरण (Phase)-I का प्रवेश पत्र आ चुका था; चरण-II का अभी नहीं आया","advt":"प्रवेश (Intake) 02/2027","exam":"चरण-I परीक्षा 22–23 सितंबर 2026 (22–23 Sep 2026) हो गई, परिणाम 18 दिसंबर 2026 (18 Dec 2026) आया; चरण-II की तिथि अभी घोषित नहीं हुई","formLast":"26 जुलाई 2026 (26 July 2026) (आवेदन पत्र बंद हो चुका है)","group":"defence","highlight":false,"key":"agniveer-vayu-02-2027","notice":"17 जून 2026 (17 June 2026) को आया था","section":"centre","siteName":"agnipathvayu.cdac.in","siteUrl":"https://agnipathvayu.cdac.in","status":"result_out","title":"अग्निवीरवायु (Agniveervayu) — भारतीय वायुसेना (Indian Air Force)"},{"admitCard":"लिखित और शारीरिक परीक्षा (PST/PET) के प्रवेश पत्र आ चुके थे","advt":"संघ लोक सेवा आयोग (UPSC) — BSF, CRPF, CISF, ITBP, SSB","exam":"लिखित परीक्षा 19 जुलाई 2026 (19 July 2026) हो गई, परिणाम 25 अगस्त 2026 (25 Aug 2026) आया; शारीरिक परीक्षा (PST/PET) 13–16 अक्टूबर 2026 (13–16 Oct 2026) हो गई; साक्षात्कार (Interview) की तिथि अभी घोषित नहीं हुई","formLast":"12 मार्च 2026 (12 Mar 2026) (आवेदन पत्र बंद हो चुका है)","group":"defence","highlight":false,"key":"upsc-capf-ac-2026","notice":"20 फ़रवरी 2026 (20 Feb 2026) को आया था","section":"centre","siteName":"upsc.gov.in","siteUrl":"https://upsc.gov.in","status":"exam_done","title":"UPSC केंद्रीय सशस्त्र पुलिस बल (CAPF) सहायक कमांडेंट (Assistant Commandant) 2026"},{"admitCard":"कंप्यूटर और शारीरिक परीक्षा (PE&MT) के प्रवेश पत्र आ चुके थे","advt":"कर्मचारी चयन आयोग (Staff Selection Commission)","exam":"कंप्यूटर परीक्षा (CBE) 18 दिसंबर 2025 – 6 जनवरी 2026 (18 Dec 2025 – 6 Jan 2026) और शारीरिक परीक्षा 18 सितंबर 2026 (18 Sep 2026) से हुई; अंतिम परिणाम 21 दिसंबर 2026 (21 Dec 2026) आ गया है","formLast":"31 अक्टूबर 2025 (31 Oct 2025) (आवेदन पत्र बंद हो चुका है)","group":"defence","highlight":false,"key":"ssc-delhi-police-constable-2025","notice":"22 सितंबर 2025 (22 Sep 2025) को आया था; 2026 की नई सूचना अभी नहीं आई है","section":"centre","siteName":"ssc.gov.in","siteUrl":"https://ssc.gov.in","status":"result_out","title":"SSC दिल्ली पुलिस कांस्टेबल (Delhi Police Constable)"},{"admitCard":"प्रवेश पत्र 9 दिसंबर 2026 (9 Dec 2026) को आ गया था","advt":"केंद्रीय माध्यमिक शिक्षा बोर्ड (CBSE)","exam":"परीक्षा 12–13 दिसंबर 2026 (12–13 Dec 2026) हो गई; उत्तर कुंजी (Answer Key) और परिणाम की तिथि अभी घोषित नहीं हुई","formLast":"10 जून 2026 (10 June 2026), दोबारा खुलकर 1 सितंबर 2026 (1 Sep 2026) तक (अब बंद है)","group":"teaching","highlight":false,"key":"ctet-dec-2026","notice":"8 मई 2026 (8 May 2026) को आया था","section":"centre","siteName":"ctet.nic.in","siteUrl":"https://ctet.nic.in","status":"exam_done","title":"केंद्रीय शिक्षक पात्रता परीक्षा (CTET) — दिसंबर 2026 (22वाँ संस्करण)"},{"admitCard":"प्रवेश पत्र 8 दिसंबर 2026 (8 Dec 2026) को आ गया था","advt":"राष्ट्रीय परीक्षा एजेंसी (NTA)","exam":"कंप्यूटर परीक्षा (CBT) 14–18 और 21 दिसंबर 2026 (14–18 & 21 Dec 2026) हो गई; परिणाम की तिथि अभी घोषित नहीं हुई","formLast":"28 अक्टूबर 2026 (28 Oct 2026), बढ़ाकर 31 अक्टूबर 2026 (31 Oct 2026) (अब बंद है)","group":"teaching","highlight":false,"key":"ugc-net-dec-2026","notice":"8 अक्टूबर 2026 (8 Oct 2026) को आया था; जून 2027 की सूचना अभी नहीं आई है","section":"centre","siteName":"ugcnet.nta.nic.in","siteUrl":"https://ugcnet.nta.nic.in","status":"exam_done","title":"UGC NET — दिसंबर 2026 (सहायक प्रोफ़ेसर (Assistant Professor) / JRF)"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले uppbpb.gov.in पर आएगा","advt":"UP पुलिस भर्ती बोर्ड (UPPRPB), सूचना (Notice) PRPB-B-18/2026","exam":"परीक्षा तिथि अभी घोषित नहीं हुई — आधिकारिक वेबसाइट पर देखो","formLast":"10 जनवरी 2027 (10 Jan 2027) — आवेदन चालू है, uppbpb.gov.in से भरो","group":"up","highlight":true,"key":"up-police-constable-2026","notice":"10 दिसंबर 2026 (10 Dec 2026) को आया है","section":"state","siteName":"uppbpb.gov.in","siteUrl":"https://uppbpb.gov.in","status":"form_open","title":"उत्तर प्रदेश पुलिस कांस्टेबल (UP Police Constable) 2026 — 2,954 पद"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले upsssc.gov.in पर आएगा","advt":"उत्तर प्रदेश अधीनस्थ सेवा चयन आयोग (UPSSSC), विज्ञापन (Advt) 26-Exam/2026","exam":"मुख्य परीक्षा 7 मार्च 2027 (7 Mar 2027) सुबह 10 बजे – दोपहर 12 बजे होगी","formLast":"1 दिसंबर 2026 (1 Dec 2026) (आवेदन पत्र बंद हो चुका है)","group":"up","highlight":false,"key":"upsssc-inter-level-2026","notice":"16 अक्टूबर 2026 (16 Oct 2026) को आया था","section":"state","siteName":"upsssc.gov.in","siteUrl":"https://upsssc.gov.in","status":"form_closed","title":"UPSSSC इंटर स्तर मुख्य परीक्षा (Inter Level Main Exam) — 1,784 पद"},{"admitCard":"प्रारंभिक परीक्षा (Prelims) का प्रवेश पत्र 1 दिसंबर 2026 (1 Dec 2026) को आ गया था","advt":"उत्तर प्रदेश लोक सेवा आयोग (UPPSC), विज्ञापन (Advt) A-1/E-1/2026","exam":"प्रारंभिक परीक्षा 6 दिसंबर 2026 (6 Dec 2026) हो गई, उत्तर कुंजी (Answer Key) 12 दिसंबर 2026 (12 Dec 2026) आई; मुख्य परीक्षा (Mains) की तिथि अभी घोषित नहीं हुई","formLast":"27 जुलाई 2026 (27 July 2026), बढ़ाकर 3 अगस्त 2026 (3 Aug 2026) (अब बंद है)","group":"up","highlight":false,"key":"uppsc-pcs-2026","notice":"25 जून 2026 (25 June 2026) को आया था","section":"state","siteName":"uppsc.up.nic.in","siteUrl":"https://uppsc.up.nic.in","status":"exam_done","title":"UPPSC सम्मिलित राज्य सेवा (PCS) 2026 — लगभग 500 पद"},{"admitCard":"प्रारंभिक परीक्षा (Prelims) का प्रवेश पत्र 3 दिसंबर 2026 (3 Dec 2026) को आ गया था","advt":"राजस्थान लोक सेवा आयोग (RPSC)","exam":"प्रारंभिक परीक्षा 6 दिसंबर 2026 (6 Dec 2026) हो गई, परिणाम 21 दिसंबर 2026 (21 Dec 2026) आया; मुख्य परीक्षा (Mains) प्रस्तावित तिथि (Tentative) 1–2 मई 2027 (1–2 May 2027) है","formLast":"3 जुलाई 2026 (3 July 2026) (आवेदन पत्र बंद हो चुका है)","group":"rajasthan","highlight":false,"key":"rpsc-ras-2026","notice":"27 मई 2026 (27 May 2026) को आया था","section":"state","siteName":"rpsc.rajasthan.gov.in","siteUrl":"https://rpsc.rajasthan.gov.in","status":"result_out","title":"RPSC राजस्थान प्रशासनिक सेवा (RAS) 2026 — 607 पद"},{"admitCard":"अभी नहीं आया — rssb.rajasthan.gov.in पर आएगा, तिथि अभी घोषित नहीं हुई","advt":"राजस्थान कर्मचारी चयन बोर्ड (RSSB), विज्ञापन (Advt) 09/2026","exam":"परीक्षा 16–18 जनवरी 2027 (16–18 Jan 2027) होगी (5 पाली (Shifts))","formLast":"2 अगस्त 2026 (2 Aug 2026) (आवेदन पत्र बंद हो चुका है)","group":"rajasthan","highlight":false,"key":"rssb-cet-graduate-2026","notice":"1 जुलाई 2026 (1 July 2026) को आया था","section":"state","siteName":"rssb.rajasthan.gov.in","siteUrl":"https://rssb.rajasthan.gov.in","status":"exam_soon","title":"RSSB सामान्य पात्रता परीक्षा (CET) स्नातक स्तर (Graduation Level) 2026"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले rssb.rajasthan.gov.in पर आएगा","advt":"राजस्थान कर्मचारी चयन बोर्ड (RSSB)","exam":"परीक्षा संभावित तिथि (Tentative) 3–5 फ़रवरी 2027 (3–5 Feb 2027) है","formLast":"17 दिसंबर 2026 (17 Dec 2026) (आवेदन पत्र बंद हो चुका है)","group":"rajasthan","highlight":false,"key":"rssb-je-2026","notice":"संशोधित सूचना 17 नवंबर 2026 (17 Nov 2026) को आई थी","section":"state","siteName":"rssb.rajasthan.gov.in","siteUrl":"https://rssb.rajasthan.gov.in","status":"form_closed","title":"RSSB कनिष्ठ अभियंता (Junior Engineer) 2026 — 1,909 पद"},{"admitCard":"कंप्यूटर, शारीरिक और दस्तावेज़ जाँच के प्रवेश पत्र आ चुके हैं; अतिरिक्त शारीरिक परीक्षा (Additional PST/PMT) का प्रवेश पत्र 25 दिसंबर 2026 (25 Dec 2026) को आया है","advt":"पंजाब पुलिस, विज्ञापन (Advt) 01/2026","exam":"कंप्यूटर परीक्षा (CBT) 1–30 जुलाई 2026 (1–30 July 2026), शारीरिक परीक्षा (PST/PMT) 15–30 अक्टूबर 2026 (15–30 Oct 2026) और दस्तावेज़ जाँच 8–20 दिसंबर 2026 (8–20 Dec 2026) हो गई; अतिरिक्त शारीरिक परीक्षा की तिथि कार्यक्रम (Schedule) के हिसाब से होगी","formLast":"30 मार्च 2026 (30 Mar 2026) (आवेदन पत्र बंद हो चुका है)","group":"punjab","highlight":false,"key":"punjab-police-constable-2026","notice":"6 मार्च 2026 (6 Mar 2026) को आया था","section":"state","siteName":"punjabpolice.gov.in","siteUrl":"https://punjabpolice.gov.in","status":"exam_running","title":"पंजाब पुलिस कांस्टेबल (Punjab Police Constable) 2026 — 3,298 पद"},{"admitCard":"सिविल (Civil) और विद्युत (Electrical) का प्रवेश पत्र दिसंबर 2026 (Dec 2026) में आ गया था; यांत्रिक (Mechanical) का अभी नहीं आया","advt":"पंजाब अधीनस्थ सेवा चयन बोर्ड (PSSSB), विज्ञापन (Advt) 07/2026","exam":"सिविल और विद्युत की परीक्षा 20 दिसंबर 2026 (20 Dec 2026) हो गई; यांत्रिक (Mechanical) की तिथि अभी घोषित नहीं हुई","formLast":"6 अप्रैल 2026 (6 Apr 2026), दोबारा खुलकर अंतिम तिथि 17 नवंबर 2026 (17 Nov 2026) रही (अब बंद है)","group":"punjab","highlight":false,"key":"psssb-je-2026","notice":"13 मार्च 2026 (13 Mar 2026) को आया था","section":"state","siteName":"sssb.punjab.gov.in","siteUrl":"https://sssb.punjab.gov.in","status":"exam_done","title":"PSSSB कनिष्ठ अभियंता (Junior Engineer) — 262 पद"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले dsssb.delhi.gov.in पर आएगा","advt":"दिल्ली अधीनस्थ सेवा चयन बोर्ड (DSSSB), विज्ञापन (Advt) 06/2026","exam":"परीक्षा तिथि अभी घोषित नहीं हुई — आधिकारिक वेबसाइट पर देखो","formLast":"11 दिसंबर 2026 (11 Dec 2026) (आवेदन पत्र बंद हो चुका है)","group":"delhi","highlight":false,"key":"dsssb-06-2026","notice":"6 नवंबर 2026 (6 Nov 2026) को आया था","section":"state","siteName":"dsssb.delhi.gov.in","siteUrl":"https://dsssb.delhi.gov.in","status":"form_closed","title":"DSSSB कनिष्ठ अभियंता (JE Electrical) और बहु-कार्य कर्मचारी (MTS) — 185 + 1,075 पद"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले bpsc.bihar.gov.in पर आएगा","advt":"बिहार लोक सेवा आयोग (BPSC)","exam":"प्रारंभिक परीक्षा (Prelims) 17 जनवरी 2027 (17 Jan 2027) दोपहर 12–2 बजे होगी (दो बार स्थगित होने के बाद पक्की तिथि)","formLast":"31 मई 2026 (31 May 2026) (आवेदन पत्र बंद हो चुका है)","group":"bihar","highlight":false,"key":"bpsc-72-cce","notice":"5 मई 2026 (5 May 2026) को आया था","section":"state","siteName":"bpsc.bihar.gov.in","siteUrl":"https://bpsc.bihar.gov.in","status":"exam_soon","title":"BPSC 72वीं संयुक्त प्रतियोगिता परीक्षा (CCE) — 1,187 पद"},{"admitCard":"अभी नहीं आया — परीक्षा से पहले bssc.bihar.gov.in पर आएगा","advt":"बिहार कर्मचारी चयन आयोग (BSSC), विज्ञापन (Advt) 02/23(A)","exam":"प्रारंभिक परीक्षा की तिथि अभी घोषित नहीं हुई — आधिकारिक वेबसाइट पर देखो","formLast":"16 फ़रवरी 2026 (16 Feb 2026) (आवेदन पत्र बंद हो चुका है)","group":"bihar","highlight":false,"key":"bssc-inter-level-2","notice":"संशोधित सूचना 27 सितंबर 2025 (27 Sep 2025) को आई थी","section":"state","siteName":"bssc.bihar.gov.in","siteUrl":"https://bssc.bihar.gov.in","status":"form_closed","title":"BSSC द्वितीय इंटर स्तर (2nd Inter Level) — 26,426 पद"},{"admitCard":"28 जनवरी 2027 (28 Jan 2027) से mppsc.mp.gov.in पर आएगा","advt":"मध्य प्रदेश लोक सेवा आयोग (MPPSC), विज्ञापन (Advt) 15/2026","exam":"प्रारंभिक परीक्षा (Prelims) 7 फ़रवरी 2027 (7 Feb 2027) को होगी; मुख्य परीक्षा (Mains) की तिथि अभी घोषित नहीं हुई","formLast":"8 जनवरी 2027 (8 Jan 2027) — आवेदन चालू है, mppsc.mp.gov.in से भरो (विलंब शुल्क (Late Fee) के साथ 12 जनवरी 2027 (12 Jan 2027) तक)","group":"mp","highlight":true,"key":"mppsc-sse-2027","notice":"24 दिसंबर 2026 (24 Dec 2026) को आया है","section":"state","siteName":"mppsc.mp.gov.in","siteUrl":"https://mppsc.mp.gov.in","status":"form_open","title":"MPPSC राज्य सेवा परीक्षा (State Service Exam) 2027 — 361 पद"},{"admitCard":"आ गया है — 3 दिसंबर 2026 (3 Dec 2026) से esb.mp.gov.in से डाउनलोड (Download) करो","advt":"मध्य प्रदेश कर्मचारी चयन मंडल (MPESB), विज्ञापन (Advt) 583/2026","exam":"लिखित परीक्षा 9 दिसंबर 2026 (9 Dec 2026) से चल रही है","formLast":"6 अक्टूबर 2026 (6 Oct 2026) (आवेदन पत्र बंद हो चुका है)","group":"mp","highlight":false,"key":"mpesb-police-constable-2026","notice":"9 सितंबर 2026 (9 Sep 2026) को आया था","section":"state","siteName":"esb.mp.gov.in","siteUrl":"https://esb.mp.gov.in","status":"exam_running","title":"MPESB पुलिस कांस्टेबल (Police Constable GD) 2026 — 7,500 पद"}],"syllabusLastCheckedAt":null};
const SEED_VIDEOS = [{"key":"math-haryana-percentage-sathee","subject":"math-haryana","topicId":"percentage","topicTitle":"प्रतिशत (Percentage)","title":"प्रतिशत के प्रश्न (Percentage Applications) — SSC","youtubeId":"jfhHLnwkOk4","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"math-ssc-percentage-sathee","subject":"math-ssc","topicId":"percentage","topicTitle":"प्रतिशत (Percentage)","title":"प्रतिशत के प्रश्न (Percentage Applications) — SSC","youtubeId":"jfhHLnwkOk4","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"math-haryana-profit-loss-sathee","subject":"math-haryana","topicId":"profit-loss","topicTitle":"लाभ और हानि (Profit and Loss)","title":"लाभ-हानि अभ्यास (Profit and Loss Exercise) — SSC","youtubeId":"Jq-bjWZ834E","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"math-ssc-profit-loss-sathee","subject":"math-ssc","topicId":"profit-loss","topicTitle":"लाभ और हानि (Profit and Loss)","title":"लाभ-हानि अभ्यास (Profit and Loss Exercise) — SSC","youtubeId":"Jq-bjWZ834E","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"reasoning-statement-conclusion-sathee","subject":"reasoning","topicId":"statement-conclusion","topicTitle":"कथन और निष्कर्ष (Statement & Conclusion)","title":"कथन और निष्कर्ष सिद्धांत (Statement and Conclusions Theory) — SSC","youtubeId":"XlYwdrf-Ej4","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"haryana-gk-marathon-exampur","subject":"haryana-gk","topicId":"haryana-gk","topicTitle":"हरियाणा सामान्य ज्ञान (Haryana GK)","title":"हरियाणा GK मैराथन क्लास (Haryana GK Marathon) — HSSC Group D","youtubeId":"o9Cvo5ibn3Q","channel":"Haryana Exams By Examपुर","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"haryana-gk-revision-rwa","subject":"haryana-gk","topicId":"haryana-gk","topicTitle":"हरियाणा सामान्य ज्ञान (Haryana GK)","title":"हरियाणा GK दोहराई क्लास (Haryana GK Revision) — HSSC Group D","youtubeId":"KpXSi9jsUS8","channel":"Haryana Exams RWA","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"haryana-gk-pyq-yogi","subject":"haryana-gk","topicId":"haryana-gk","topicTitle":"हरियाणा सामान्य ज्ञान (Haryana GK)","title":"हरियाणा GK के पूछे गए प्रश्न (Haryana GK PYQs) — HSSC, CET, Police","youtubeId":"Rot7iTZOFT8","channel":"Mathematical yogi","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"india-polity-parcham","subject":"india","topicId":"polity","topicTitle":"भारतीय संविधान (Indian Constitution)","title":"संविधान निर्माण और मूल बातें (Polity Marathon) — SSC/Railway","youtubeId":"s0_uW1FHkms","channel":"Parcham Classes","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"india-articles-dmyquest","subject":"india","topicId":"polity","topicTitle":"भारतीय संविधान (Indian Constitution)","title":"भारत में प्रथम और संविधान के अनुच्छेद (First in India & Articles) — SSC","youtubeId":"xpGX6WBZD9M","channel":"DMyQuest","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"english-determiners-sathee","subject":"english","topicId":"determiners","topicTitle":"निर्धारक (Determiners)","title":"Much/Many के नियम (Determiners) — SSC","youtubeId":"zIMNQo1h0c8","channel":"SATHEE-SSC (Swayam Prabha)","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"english-noun-sathee","subject":"english","topicId":"noun","topicTitle":"संज्ञा (Noun)","title":"संज्ञा (Noun) — SSC CGL English","youtubeId":"aikYiysLI0g","channel":"KARTHIKEYA INSIGHTS","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"computer-complete-guru","subject":"computer","topicId":"computer-basics","topicTitle":"कंप्यूटर मूल बातें (Computer Basics)","title":"पूरा कंप्यूटर एक वीडियो में (Complete Computer) — SSC/Railway","youtubeId":"tbpAp1o2HjE","channel":"SSC Guru Talks","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"computer-gk-deeksha","subject":"computer","topicId":"computer-basics","topicTitle":"कंप्यूटर मूल बातें (Computer Basics)","title":"कंप्यूटर परिचय और महत्वपूर्ण तथ्य (Computer GK) — SSC","youtubeId":"fJfd0rkemkg","channel":"Deeksha Current Affairs","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"science-oneshot-rwa","subject":"science","topicId":"general-science","topicTitle":"सामान्य विज्ञान (General Science)","title":"भौतिकी, रसायन, जीव विज्ञान एक साथ (Science One Shot) — SSC","youtubeId":"_AoCESwdOUI","channel":"RWA SSC EXAMS","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"science-pyq-rbe","subject":"science","topicId":"general-science","topicTitle":"सामान्य विज्ञान (General Science)","title":"विज्ञान के पूछे गए प्रश्न (Science PYQs) — SSC","youtubeId":"7eTNqDUqK7U","channel":"RBE Revolution By Education","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"reasoning-blood-pillars","subject":"reasoning","topicId":"blood-relation","topicTitle":"रक्त संबंध (Blood Relation)","title":"रक्त संबंध भाग-1 (Blood Relation) — SSC/Railway","youtubeId":"nQ_PuWGCJYc","channel":"Pillars247","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"reasoning-expected-airgurukul","subject":"reasoning","topicId":"reasoning-practice","topicTitle":"तर्कशक्ति अभ्यास (Reasoning Practice)","title":"तर्कशक्ति महत्वपूर्ण प्रश्न (Reasoning Expected Questions) — SSC","youtubeId":"RQKo4OiF1xw","channel":"airGurukul SSC Exams","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"hindi-vyakaran-dkgupta","subject":"hindi","topicId":"hindi-vyakaran","topicTitle":"हिंदी व्याकरण (Hindi Grammar)","title":"संपूर्ण हिंदी व्याकरण (Complete Hindi Grammar) — NCERT","youtubeId":"nrYr7lpwqqs","channel":"DK gupta: Online Video For Govt. Exams","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"hindi-vyakaran-hssc","subject":"hindi","topicId":"hindi-vyakaran","topicTitle":"हिंदी व्याकरण (Hindi Grammar)","title":"HSSC हिंदी व्याकरण पिछले प्रश्न (Hindi Grammar PYQs) — 50 प्रश्न","youtubeId":"vVYuGlqOviE","channel":"Exam_crack_by_sonam","createdAt":"2026-12-26T00:00:00.000Z"},{"key":"hindi-vyakaran-global","subject":"hindi","topicId":"hindi-vyakaran","topicTitle":"हिंदी व्याकरण (Hindi Grammar)","title":"हिंदी व्याकरण एक नज़र में (Hindi Grammar Revision) — 150 प्रश्न","youtubeId":"6lLFp7h3gIw","channel":"Global Academy","createdAt":"2026-12-26T00:00:00.000Z"}];

// Sirf official websites — bot inhi ko padhta hai, private site nahi.
const EXAM_SOURCES = [
  { section: "haryana", group: "haryana", siteName: "हरियाणा कर्मचारी चयन आयोग (HSSC)", url: "https://hssc.gov.in/" },
  { section: "haryana", group: "haryana", siteName: "हरियाणा विद्यालय शिक्षा बोर्ड, भिवानी (BSEH)", url: "https://bseh.org.in/" },
  { section: "haryana", group: "haryana", siteName: "हरियाणा लोक सेवा आयोग (HPSC)", url: "https://hpsc.gov.in/" },
  { section: "centre", group: "ssc", siteName: "कर्मचारी चयन आयोग (SSC)", url: "https://ssc.gov.in/" },
  { section: "centre", group: "upsc", siteName: "संघ लोक सेवा आयोग (UPSC)", url: "https://upsc.gov.in/" },
  { section: "centre", group: "railway", siteName: "रेलवे भर्ती बोर्ड (RRB)", url: "https://rrb.indianrailways.gov.in/" },
  { section: "centre", group: "banking", siteName: "IBPS", url: "https://www.ibps.in/" },
  { section: "centre", group: "defence", siteName: "भारतीय सेना भर्ती (Join Indian Army)", url: "https://joinindianarmy.nic.in/" },
  { section: "centre", group: "teaching", siteName: "CTET (CBSE)", url: "https://ctet.nic.in/" },
  { section: "state", group: "up", siteName: "उत्तर प्रदेश पुलिस भर्ती बोर्ड (UPPRPB)", url: "https://uppbpb.gov.in/" },
  { section: "state", group: "rajasthan", siteName: "राजस्थान कर्मचारी चयन बोर्ड (RSSB)", url: "https://rssb.rajasthan.gov.in/" },
  { section: "state", group: "punjab", siteName: "पंजाब अधीनस्थ सेवा चयन बोर्ड (SSSB Punjab)", url: "https://sssb.punjab.gov.in/" },
  { section: "state", group: "delhi", siteName: "दिल्ली अधीनस्थ सेवा चयन बोर्ड (DSSSB)", url: "https://dsssb.delhi.gov.in/" },
  { section: "state", group: "bihar", siteName: "बिहार कर्मचारी चयन आयोग (BSSC)", url: "https://bssc.bihar.gov.in/" },
  { section: "state", group: "mp", siteName: "मध्य प्रदेश लोक सेवा आयोग (MPPSC)", url: "https://mppsc.mp.gov.in/" },
];
const SYLLABUS_SOURCES = EXAM_SOURCES.slice(0, 5);
const OFFICIAL_SUFFIXES = [".gov.in", ".nic.in", "bseh.org.in", "ibps.in", "sbi.bank.in", "sbi.co.in", "rbi.org.in", "nta.ac.in", "cdac.in"];
const STATUSES = ["form_open", "form_closed", "admit_card", "exam_soon", "exam_running", "exam_done", "result_out", "tentative"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      // App ke andar wala version (APK embedded, 2027-01-03) file://
      // se API bulata hai; use jawab padhne do.
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, X-CM-App",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    },
  });
}
function isOfficialUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return OFFICIAL_SUFFIXES.some((s) => host === s.replace(/^\./, "") || host.endsWith(s));
  } catch { return false; }
}
function cleanText(value, max) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}
async function hashClientKey(key) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "notice";
}

async function kvGet(env, key, fallback) {
  if (!env.CM_KV) return fallback;
  try {
    const raw = await env.CM_KV.get(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
async function kvPut(env, key, value) {
  if (!env.CM_KV) return false;
  try { await env.CM_KV.put(key, JSON.stringify(value)); return true; } catch { return false; }
}

async function aiTextInfo(env, model, system, user, maxTokens, opts = {}) {
  if (!env.AI) throw new Error("AI binding nahi hai");
  const run = async (m) => {
    const out = await env.AI.run(m, {
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_tokens: maxTokens,
      temperature: typeof opts.temperature === "number" ? opts.temperature : 0.3,
    });
    const text = typeof out === "string" ? out : (out && (out.response || out.result)) || "";
    if (!text || !String(text).trim()) throw new Error("AI khali jawab");
    return { text: String(text).trim(), model: m };
  };
  try { return await run(model); } catch (e) {
    const fb = opts.fallbackModel || FALLBACK_MODEL;
    if (!fb || model === fb) throw e;
    return run(fb);
  }
}
async function aiText(env, model, system, user, maxTokens) {
  return (await aiTextInfo(env, model, system, user, maxTokens)).text;
}
// Jawab Devanagari Hindi mein hai ya nahi (Roman Hindi bhi pakdo).
function looksDevanagari(text) {
  const t = String(text || "");
  const dev = (t.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (t.match(/[A-Za-z]/g) || []).length;
  return dev >= 10 && dev >= latin * 0.5;
}
async function toDevanagari(env, text, maxTokens) {
  if (looksDevanagari(text)) return { text, model: null };
  try {
    return await aiTextInfo(env, FAST_MODEL,
      "Convert the given answer into easy Hindi in Devanagari script only. Keep facts, numbers and options exactly the same; difficult words may keep English in brackets. Add nothing new. Output only the converted answer.",
      text, maxTokens, { temperature: 0.1, fallbackModel: ASK_MODEL });
  } catch { return { text, model: null }; }
}
function parseAiJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

// Cache API se roz ki ginati (KV write quota bachane ke liye).
async function bumpCounter(key, cap) {
  try {
    const cache = caches.default;
    const req = new Request(`https://cm-limit.local/${key}`);
    const hit = await cache.match(req);
    const count = hit ? Number(await hit.text()) || 0 : 0;
    if (count >= cap) return false;
    await cache.put(req, new Response(String(count + 1), {
      headers: { "Cache-Control": "max-age=90000" },
    }));
    return true;
  } catch { return true; }
}


// ---------------- Developer video upload (sirf developer) ----------------
// Developer code pehle Cloudflare ke DEV_CODE secret variable mein
// rakha jata hai (kam se kam 6 akshar) — code kabhi is file/repo mein
// nahi likha jata. Settings se code badalne par naya code KV mein
// sirf salted hash bankar save hota hai ("devCode" key) aur wahi
// chalta hai; baad mein Cloudflare dashboard mein DEV_CODE badal diya
// jaye to wahi naya secret master ban jata hai (purana KV code band).
// Upload ki hui video file KV mein (25 MB tak), list "devVideos" key mein;
// YouTube link ka sirf id save hota hai. Students Videos page par dekhte
// hain (/api/videos mein developer video sabse upar aate hain).
const DEV_VIDEO_SUBJECTS = ["haryana-gk", "india", "math-haryana", "math-ssc", "reasoning", "english", "computer", "science", "hindi"];
const DEV_VIDEO_MAX_BYTES = 25 * 1024 * 1024;
function devSecretConfigured(env) {
  return typeof env.DEV_CODE === "string" && env.DEV_CODE.length >= 6;
}
async function devCodeRecord(env) {
  const record = await kvGet(env, "devCode", null);
  return record && typeof record.hash === "string" && typeof record.salt === "string"
    ? record : null;
}
// Code set hai ya nahi — DEV_CODE secret ho ya Settings se badla hua
// KV code ho, dono mein se ek bhi ho to code chalu hai.
async function devCodeConfigured(env) {
  if (devSecretConfigured(env)) return true;
  return Boolean(await devCodeRecord(env));
}
async function devCodeOk(env, request, code) {
  if (typeof code !== "string" || !code) return false;
  const secretHash = devSecretConfigured(env) ? await hashClientKey(env.DEV_CODE) : null;
  const record = await devCodeRecord(env);
  // Settings se badla code tab tak chalta hai jab tak DEV_CODE secret
  // wahi hai jo badalte samay tha; secret badla to secret hi master.
  const recordActive = Boolean(record) &&
    (!secretHash || record.secretHash === secretHash);
  let ok = false;
  if (recordActive) {
    ok = (await hashClientKey(`${record.salt}:${code}`)) === record.hash;
  } else if (secretHash) {
    ok = (await hashClientKey(code)) === secretHash;
  }
  if (ok) return true;
  // Galat code ki koshishen gin lo taaki koi baar-baar guess na kare.
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  await bumpCounter(`dev-try/${day}/${ip}`, 30);
  return false;
}
// Settings se Developer Code badalna: purana code sahi ho tabhi naya
// code save hota hai. Pehla code yahan se nahi banta — woh sirf
// Cloudflare ke DEV_CODE secret se banta hai, taaki koi aur pehle
// apna code rakhkar developer na ban jaye.
async function handleDevCodeChange(request, env) {
  let body = {};
  try { body = await request.json(); } catch { /* code khali */ }
  const newCode = typeof body.code === "string" ? body.code.trim() : "";
  if (newCode.length < 6 || newCode.length > 100) {
    return json({ ok: false, error: "Naya code kam se kam 6 akshar ka rakho — aisa rakho jo sirf aapko pata ho, koi guess na kar sake." });
  }
  if (!(await devCodeConfigured(env))) {
    return json({ ok: false, error: "Developer Code abhi set nahi hai. Pehle Cloudflare dashboard mein DEV_CODE naam ka secret variable banao aur apna code rakho, phir yahan se code badal sakte ho." });
  }
  if (!(await devCodeOk(env, request, typeof body.currentCode === "string" ? body.currentCode : ""))) {
    return json({ ok: false, error: "Purana Developer Code galat hai — code nahi badla. Sahi purana code dalo." });
  }
  if (!env.CM_KV) {
    return json({ ok: false, error: "Server storage (CM_KV) setting pending hai — code save nahi ho paya." });
  }
  const salt = [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const saved = await kvPut(env, "devCode", {
    salt,
    hash: await hashClientKey(`${salt}:${newCode}`),
    secretHash: devSecretConfigured(env) ? await hashClientKey(env.DEV_CODE) : null,
    updatedAt: new Date().toISOString(),
  });
  if (!saved) {
    return json({ ok: false, error: "Code save nahi ho paya — phir try karo." });
  }
  return json({ ok: true, error: null });
}
function parseYoutubeId(input) {
  const text = typeof input === "string" ? input.trim() : "";
  if (/^[A-Za-z0-9_-]{6,20}$/.test(text)) return text;
  try {
    const u = new URL(text);
    const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, "");
    let id = null;
    if (host === "youtu.be") id = u.pathname.split("/").filter(Boolean)[0] || null;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else {
        const parts = u.pathname.split("/").filter(Boolean);
        if (["shorts", "embed", "live", "v"].includes(parts[0] || "")) id = parts[1] || null;
      }
    }
    return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
  } catch { return null; }
}
function devVideoOut(v) {
  return {
    id: v.id, subject: v.subject, topicId: v.topicId, topicTitle: v.topicTitle,
    title: v.title, kind: v.kind, youtubeId: v.youtubeId || null,
    url: v.kind === "file" ? `/api/dev-videos/file/${v.id}` : null,
    sizeBytes: v.sizeBytes || 0, createdAt: v.createdAt,
  };
}
async function handleDevVideoUpload(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Video nahi mila — phir try karo.", video: null }); }
  if (!(await devCodeOk(env, request, body.code))) {
    return json({ ok: false, error: "Ye option sirf developer ke liye hai — video upload nahi hua.", video: null });
  }
  if (!env.CM_KV) return json({ ok: false, error: "Server storage (CM_KV) setting pending hai.", video: null });
  const subject = cleanText(body.subject, 40);
  const topicId = cleanText(body.topicId, 120);
  const topicTitle = cleanText(body.topicTitle, 300);
  const title = cleanText(body.title, 200);
  const kind = body.kind === "youtube" ? "youtube" : "file";
  if (!DEV_VIDEO_SUBJECTS.includes(subject) || !/^[A-Za-z0-9_-]+$/.test(topicId) || !topicTitle || title.length < 3) {
    return json({ ok: false, error: "Subject, topic aur title sahi se bharo.", video: null });
  }
  const id = `dev-${crypto.randomUUID()}`;
  const entry = {
    id, subject, topicId, topicTitle, title, kind,
    youtubeId: null, contentType: null, sizeBytes: 0,
    createdAt: new Date().toISOString(),
  };
  if (kind === "youtube") {
    entry.youtubeId = parseYoutubeId(body.youtubeUrl);
    if (!entry.youtubeId) {
      return json({ ok: false, error: "YouTube link sahi nahi laga — video ka pura link paste karo, jaise https://youtu.be/xxxx", video: null });
    }
  } else {
    const name = cleanText(body.fileName, 200).toLowerCase();
    const type = cleanText(body.contentType, 100).toLowerCase();
    const ext = name.split(".").pop() || "";
    const typeByExt = { mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime", "3gp": "video/3gpp", mkv: "video/x-matroska" };
    entry.contentType = type.startsWith("video/") ? type : (typeByExt[ext] || null);
    if (!entry.contentType) {
      return json({ ok: false, error: "Ye video file nahi lagi — MP4, MOV ya WebM video chuno.", video: null });
    }
    const base64 = typeof body.fileBase64 === "string" ? body.fileBase64.replace(/^data:[^,]*,/, "") : "";
    if (!base64) return json({ ok: false, error: "Video file padh nahi paya — phir se video chuno.", video: null });
    let bytes;
    try {
      bytes = await (await fetch(`data:application/octet-stream;base64,${base64}`)).arrayBuffer();
    } catch {
      return json({ ok: false, error: "Video file padh nahi paya — phir se video chuno.", video: null });
    }
    if (!bytes.byteLength) return json({ ok: false, error: "Video file khali hai — dusra video chuno.", video: null });
    if (bytes.byteLength > DEV_VIDEO_MAX_BYTES) {
      return json({ ok: false, error: "Video 25 MB se bada hai — chhota video upload karo, ya bada video YouTube par upload karke uska link add karo.", video: null });
    }
    entry.sizeBytes = bytes.byteLength;
    try {
      await env.CM_KV.put(`devVideoFile/${id}`, bytes);
    } catch {
      return json({ ok: false, error: "Video save nahi ho paya — phir try karo, ya YouTube link add karo.", video: null });
    }
  }
  const list = await kvGet(env, "devVideos", []);
  list.unshift(entry);
  await kvPut(env, "devVideos", list.slice(0, 300));
  return json({ ok: true, error: null, video: devVideoOut(entry) });
}
async function handleDevVideoFile(request, env, id) {
  if (!env.CM_KV || !/^[A-Za-z0-9-]+$/.test(id)) return json({ ok: false, error: "Video nahi mila." }, 404);
  const list = await kvGet(env, "devVideos", []);
  const entry = list.find((v) => v && v.id === id && v.kind === "file");
  if (!entry) return json({ ok: false, error: "Video nahi mila." }, 404);
  const bytes = await env.CM_KV.get(`devVideoFile/${id}`, { type: "arrayBuffer" });
  if (!bytes) return json({ ok: false, error: "Video nahi mila." }, 404);
  const total = bytes.byteLength;
  const headers = {
    "Content-Type": entry.contentType || "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
    "Access-Control-Allow-Origin": "*",
  };
  const range = request.headers.get("Range") || "";
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (match && (match[1] || match[2])) {
    let start = match[1] ? Number(match[1]) : 0;
    let end = match[2] ? Number(match[2]) : total - 1;
    if (!match[1]) { start = Math.max(0, total - Number(match[2])); end = total - 1; }
    end = Math.min(end, total - 1);
    if (start > end || start >= total) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    }
    return new Response(bytes.slice(start, end + 1), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(bytes, { headers: { ...headers, "Content-Length": String(total) } });
}


// ---------------- Teacher awaaz (server TTS fallback) ----------------
// Android WebView mein Hindi voice aksar nahi milti. Phone voice na
// mile to app yahan se awaaz mangta hai. Workers AI ke TTS model
// (melotts/aura) Hindi nahi bolte, isliye free translate-tts awaaz
// server se laakar dete hain. Text chhote tukdon mein jata hai.
const TTS_LANGS = {
  hi: "hi", pa: "pa", en: "en-IN", mr: "mr", bn: "bn", gu: "gu",
  ur: "ur", ta: "ta", te: "te", kn: "kn", ml: "ml", or: "or", as: "as",
};
function ttsChunks(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (!clean) return [];
  const parts = clean.match(/[^।.!?,;]+[।.!?,;]?\s*/g) || [clean];
  const chunks = [];
  let cur = "";
  for (const part of parts) {
    let p = part.trim();
    while (p.length > 180) {
      const cut = p.lastIndexOf(" ", 180);
      const at = cut > 60 ? cut : 180;
      if (cur) { chunks.push(cur); cur = ""; }
      chunks.push(p.slice(0, at).trim());
      p = p.slice(at).trim();
    }
    if (cur && cur.length + p.length + 1 > 180) { chunks.push(cur); cur = p; }
    else cur = cur ? cur + " " + p : p;
  }
  if (cur) chunks.push(cur);
  return chunks.filter(Boolean).slice(0, 6);
}
async function handleTts(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Text nahi mila." }, 400); }
  const langKey = String(body.lang || "hi-IN").split("-")[0].toLowerCase();
  const tl = TTS_LANGS[langKey];
  const chunks = ttsChunks(body.text);
  if (!tl || chunks.length === 0) return json({ ok: false, error: "Bhasha ya text sahi nahi hai." }, 400);
  // Final batch: ek hi text ki awaaz Cache API se wapas do (dobara
  // sunne par turant), aur chunks ek ke baad ek nahi — saath-saath
  // (parallel) lao, kram (order) wahi rakho.
  const cacheKey = new Request(
    "https://cm-tts.local/" + (await hashClientKey(tl + "\n" + chunks.join("\n"))));
  try {
    const hit = await caches.default.match(cacheKey);
    if (hit) return hit;
  } catch { /* cache na mile to neeche banao */ }
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await bumpCounter(`tts-ip/${day}/${ip}`, 600))) {
    return json({ ok: false, error: "Aaj ki awaaz limit poori ho gayi — kal phir sunna." }, 429);
  }
  const fetchChunk = async (chunk) => {
    const q = encodeURIComponent(chunk);
    const urls = [
      "https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=" + encodeURIComponent(tl) + "&q=" + q,
      "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + encodeURIComponent(tl) + "&q=" + q,
    ];
    let got = null, lastStatus = 0;
    for (const url of urls) {
      try {
        const res = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
            "Referer": "https://translate.google.com/",
            "Accept": "audio/mpeg,audio/*",
          },
        });
        lastStatus = res.status;
        const ct = res.headers.get("Content-Type") || "";
        if (res.ok && (ct.includes("audio") || ct.includes("octet-stream"))) {
          got = new Uint8Array(await res.arrayBuffer());
          if (got.length > 500) break;
          got = null;
        }
      } catch { lastStatus = -1; }
    }
    if (!got) throw new Error("upstream " + lastStatus);
    return got;
  };
  let audios;
  try {
    audios = await Promise.all(chunks.map(fetchChunk));
  } catch (err) {
    return json({ ok: false, error: "Awaaz nahi ban payi (" + String((err && err.message) || err).slice(0, 60) + ") — thodi der baad phir koshish karo." }, 502);
  }
  const total = audios.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of audios) { out.set(a, off); off += a.length; }
  const res = new Response(out, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=604800" },
  });
  try { await caches.default.put(cacheKey, res.clone()); } catch { /* cache optional hai */ }
  return res;
}


// ---------------- Ask AI mic (server transcribe) ----------------
// Android WebView ka SpeechRecognition permission par atak jata hai,
// isliye app recording bhejta hai aur Workers AI Whisper use likhta hai.
async function handleTranscribe(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Recording nahi mili — phir bolo." }, 400); }
  const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : "";
  if (!audioBase64 || audioBase64.length > 12000000) {
    return json({ ok: false, error: "Recording padh nahi payi — phir record karo." }, 400);
  }
  if (!env.AI) return json({ ok: false, error: "AI server setting (AI binding) pending hai." }, 503);
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await bumpCounter(`mic-ip/${day}/${ip}`, 200))) {
    return json({ ok: false, error: "Aaj ki mic limit poori ho gayi — keyboard mic use karo." }, 429);
  }
  // Kapil 2027-01-02: mic saari bhasha samjhe — boli hui bhasha
  // Whisper khud pehchane (auto-detect), koi bhasha force nahi.
  // Sirf JAWAB ki bhasha app setting se set hoti hai (answerLanguage),
  // woh transcription ko nahi badalti, sirf jawab ke liye wapas jati hai.
  const answerLanguage = String(body.answerLanguage || body.language || "hi").toLowerCase().split("-")[0];
  const durationMs = Number(body.durationMs) || 0;
  if (durationMs && durationMs < 700) {
    return json({ ok: false, error: "too-short" }, 400);
  }
  const runTurbo = (extra) => {
    const input = {
      audio: audioBase64,
      task: "transcribe",
      // language jaan-bujh kar NAHI bhejte: auto-detect har bhasha.
      condition_on_previous_text: false,
      no_speech_threshold: 0.4,
      ...extra,
    };
    return env.AI.run("@cf/openai/whisper-large-v3-turbo", input);
  };
  const textOf = (out) => String((out && (out.text || out.transcription)) || "").trim();
  const langOf = (out) => String((out && (out.language || (out.transcription_info && out.transcription_info.language))) || "").trim();
  try {
    let text = "";
    let detectedLanguage = "";
    try {
      const first = await runTurbo({});
      text = textOf(first);
      detectedLanguage = langOf(first);
      // Bahut chhota tukda aaya ("You"/"U") to dusre tareeke se phir
      // suno: VAD ke saath, phir bhi auto-detect. Lamba wala rakho.
      if (text.replace(/\s+/g, "").length < 4) {
        try {
          const retryOut = await runTurbo({ vad_filter: true });
          const retry = textOf(retryOut);
          if (retry.length > text.length) { text = retry; detectedLanguage = langOf(retryOut) || detectedLanguage; }
        } catch { /* pehla jawab hi rakho */ }
      }
    } catch { /* neeche fallback chalega */ }
    if (!text) {
      // Turbo khaali/error de to purana Whisper bhi try karo —
      // kuch phone ki recording (mp4/aac) turbo par atak jati hai.
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      text = textOf(await env.AI.run("@cf/openai/whisper", { audio: [...bytes] }));
    }
    if (!text) throw new Error("empty transcript");
    return json({ ok: true, text, detectedLanguage, answerLanguage });
  } catch {
    return json({ ok: false, error: "Is baar awaaz likh nahi payi — ek baar phir saaf bolo. (" + String(body.mimeType || "?") + ")" }, 502);
  }
}


// ---------------- Ask AI camera (photo se sawal) ----------------
// Photo sirf jawab ke liye AI ko jati hai, KV mein save nahi hoti.
async function handleAskImage(request, env) {
  const t0 = Date.now();
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Photo nahi mili — phir bhejo." }, 400); }
  const image = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
  const question = cleanText(body.question, 500);
  if (!image || image.length > 2500000) {
    return json({ ok: false, error: "Photo bahut badi hai — chhoti photo bhejo." }, 400);
  }
  if (!env.AI) return json({ ok: false, error: "AI server setting (AI binding) pending hai." }, 503);
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await bumpCounter(`photo-ip/${day}/${ip}`, 30))) {
    return json({ ok: false, error: "Aaj ki photo limit poori ho gayi — kal phir bhejo." }, 429);
  }
  const dataUrl = image.startsWith("data:") ? image : `data:image/jpeg;base64,${image}`;
  // Final batch (QA 2027-01-03): pehle vision model seedha jawab
  // gadhta tha (hallucination, 20-37s). Ab OCR-FIRST: pehle photo ka
  // likha hua chhote English prompt se bilkul vaisa hi utaaro, phir
  // tez text model sirf usi transcript se Hindi jawab de. Transcript
  // khaali ho to imaandari se saaf photo maango — jawab mat gado.
  const ocrPrompt =
    "Transcribe ALL text visible in this image exactly, line by line, " +
    "in its original language and script. Include numbers, options " +
    "(A/B/C/D), formulas and labels. Do NOT answer, solve, explain, " +
    "translate or add anything. If there is no readable text but a " +
    "diagram/figure, briefly list only the visible shapes and labels. " +
    "If nothing is readable, reply with exactly: NO_TEXT";
  const textOf = (out) => String((out && (out.answer || out.response || out.description || out.text || out.caption)) || "").trim();
  const usable = (t) => {
    const clean = String(t || "").trim();
    if (!clean || /^NO_TEXT\.?$/i.test(clean)) return "";
    if (clean.replace(/\s+/g, "").length < 3) return "";
    return clean.slice(0, 3000);
  };
  const errors = [];
  let transcript = "", ocrModel = "";
  try {
    const out = await env.AI.run(VISION_MODEL, {
      task: "query", image: dataUrl, question: ocrPrompt,
      reasoning: false, max_tokens: 400,
    });
    transcript = usable(textOf(out));
    if (transcript) ocrModel = VISION_MODEL;
  } catch (err) { errors.push("moondream:" + String((err && err.message) || err).slice(0, 120)); }
  if (!transcript) {
    try {
      try { await env.AI.run(VISION_FALLBACK_MODEL, { prompt: "agree" }); } catch { /* pehle se agree ho sakta hai */ }
      const out = await env.AI.run(VISION_FALLBACK_MODEL, {
        messages: [{ role: "user", content: ocrPrompt }],
        image: dataUrl, max_tokens: 400, temperature: 0.1,
      });
      transcript = usable(textOf(out));
      if (transcript) ocrModel = VISION_FALLBACK_MODEL;
    } catch (err) { errors.push("llama-vision:" + String((err && err.message) || err).slice(0, 120)); }
  }
  const ocrMs = Date.now() - t0;
  if (!transcript) {
    return json({
      ok: false,
      error: "Photo mein likha saaf padh nahi paya — roshni mein seedhi aur paas se photo lekar phir bhejo, ya sawal likh/bol kar poochho.",
      model: ocrModel || VISION_MODEL, ocrModel: ocrModel || VISION_MODEL,
      transcript: "", timingMs: { ocr: ocrMs, total: Date.now() - t0 },
      detail: errors.join(" | ").slice(0, 200),
    }, 422);
  }
  try {
    const ask = question || "Photo mein diye sawal ka jawab samjhao";
    const made = await aiTextInfo(env, FAST_MODEL,
      "तुम हरियाणा (HSSC/CET/Police) और SSC के अनुभवी शिक्षक हो। " +
      "नीचे photo से पढ़ा गया text (transcript) है — जवाब सिर्फ़ उसी पर आधारित रखो, " +
      "transcript में जो नहीं है वह मत गढ़ो। Options हों तो पहले सही option एक पंक्ति में, " +
      "फिर छोटे चरणों में हल, अंत में '⚡ छोटी तरकीब (Short Trick):'। " +
      "आसान हिंदी (Devanagari) में जवाब दो, मुश्किल शब्द का English अर्थ कोष्ठक में। " +
      "गणना जाँचकर लिखो। जो पक्का न हो, साफ़ कहो कि पक्का नहीं है — अंदाज़ा मत लगाओ।",
      `Photo se padha gaya text:\n${transcript}\n\nविद्यार्थी का सवाल: ${ask}`,
      300, { temperature: 0.2, fallbackModel: ASK_MODEL });
    // Roman Hindi / English jawab aaye to Devanagari mein badlo.
    const conv = await toDevanagari(env, made.text, 300);
    return json({
      ok: true, answer: conv.text.slice(0, 4000),
      model: made.model, ocrModel, transcript: transcript.slice(0, 1200),
      timingMs: { ocr: ocrMs, total: Date.now() - t0 },
    });
  } catch (err) {
    return json({
      ok: false,
      error: "Photo padh liya, par jawab nahi ban paya — ek baar phir Send dabao.",
      ocrModel, transcript: transcript.slice(0, 1200),
      timingMs: { ocr: ocrMs, total: Date.now() - t0 },
      detail: String((err && err.message) || err).slice(0, 160),
    }, 502);
  }
}

// ---------------- Ask AI ----------------

// ---- Freak-type fact-check (Kapil 2027-01-03): Ask AI ki jaankari
// trusted internet sources se check karke. Source jawab mein nahi
// dikhta, sirf sahi jaankari. Sarkari/official sabse upar, phir
// Britannica/Wikipedia, phir bharosemand news.
const CM_TRUSTED_NEWS=["bbc.com","bbc.co.uk","reuters.com","apnews.com","thehindu.com","indianexpress.com","ptinews.com","ndtv.com","timesofindia.indiatimes.com","hindustantimes.com","amarujala.com","jagran.com","bhaskar.com","pib.gov.in"];
function cmHost(url){try{return new URL(String(url||"")).hostname.toLowerCase().replace(/^www\./,"");}catch{return "";}}
function cmTrustedScore(url){const h=cmHost(url);if(!h)return 0;
  if(/(^|\.)(gov\.in|nic\.in|gov|mil)$/.test(h))return 100;
  if(["who.int","un.org","unesco.org","worldbank.org","imf.org"].some(d=>h===d||h.endsWith("."+d)))return 95;
  if(h.endsWith(".edu")||h.endsWith(".ac.in")||h.includes("britannica.com"))return 85;
  if(h.endsWith("wikipedia.org"))return 75;
  if(CM_TRUSTED_NEWS.some(d=>h===d||h.endsWith("."+d)))return 65;
  if(h.endsWith(".org"))return 40;return 15;}
function cmDecode(t){return String(t||"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&nbsp;/g," ");}
function cmStrip(t){return cmDecode(String(t||"").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();}
async function cmFetchText(url,ms=2500){try{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
  const r=await fetch(url,{signal:c.signal,headers:{"User-Agent":"Mozilla/5.0 (compatible; CompetitionMaster/1.0)"}});clearTimeout(t);
  if(!r.ok)return "";return (await r.text()).slice(0,400000);}catch{return "";}}
async function cmFetchJson(url,ms=2500){const t=await cmFetchText(url,ms);try{return t?JSON.parse(t):null;}catch{return null;}}
function cmExtractDate(t){const m=String(t||"").match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/)||String(t||"").match(/\b(0?[1-9]|[12]\d|3[01])\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(20\d{2})\b/i);return m?m[0]:"";}
const CM_HINDI_MAP={"हरियाणा":"Haryana","भारत":"India","राज्य":"state","पशु":"animal","पक्षी":"bird","फूल":"flower","वृक्ष":"tree","पेड़":"tree","नृत्य":"dance","खेल":"sport","राजधानी":"capital","मुख्यमंत्री":"chief minister","राज्यपाल":"governor","राष्ट्रपति":"president","प्रधानमंत्री":"prime minister","पहला":"first","पहले":"first","पहली":"first","वर्तमान":"current","जिला":"district","ज़िला":"district","नदी":"river","जनसंख्या":"population","क्षेत्रफल":"area","स्थापना":"founded","गठन":"formation","इतिहास":"history","परीक्षा":"exam","भर्ती":"recruitment","योजना":"scheme","सरकार":"government","कौन":"who","कब":"when","कहाँ":"where","क्या":"what","कितने":"how many","कितना":"how much","बताओ":"", "है":"","हैं":"","का":"","की":"","के":"","में":"","पर":"","से":"","और":"and","haryana":"Haryana","bharat":"India","rajya":"state","pashu":"animal","pakshi":"bird","phool":"flower","ped":"tree","nritya":"dance","khel":"sport","rajdhani":"capital","mukhyamantri":"chief minister","rajyapal":"governor","rashtrapati":"president","pradhanmantri":"prime minister","pehla":"first","pehle":"first","vartaman":"current","jila":"district","nadi":"river","jansankhya":"population","kshetrafal":"area","sthapna":"founded","gathan":"formation","itihas":"history","pariksha":"exam","bharti":"recruitment","yojana":"scheme","sarkar":"government","kaun":"who","kab":"when","kahan":"where","kya":"","kitne":"how many","kitna":"how much","batao":"","hai":"","hain":"","ka":"","ki":"","ke":"","mein":"","par":"","se":"","aur":"and"};
function cmSearchQuery(q){return String(q||"").replace(/[?!.।,;:"'()[\]{}]/g," ").split(/\s+/).map(w=>CM_HINDI_MAP[w]!==undefined?CM_HINDI_MAP[w]:(CM_HINDI_MAP[w.toLowerCase()]!==undefined?CM_HINDI_MAP[w.toLowerCase()]:w)).filter(Boolean).join(" ").replace(/\s+/g," ").trim().slice(0,200);}
function cmParseBrave(html){const out=[];const re=/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>[\s\S]{0,3500}?search-snippet-title[^>]*title="([^"]+)"[\s\S]{0,900}?class="content[^"]*"[^>]*>([\s\S]*?)<\/div>/g;let m;
  while((m=re.exec(String(html||"")))&&out.length<6){const url=cmDecode(m[1]);if(/brave\.com/.test(cmHost(url)))continue;
  const title=cmStrip(m[2]),snippet=cmStrip(m[3]);if(title&&snippet)out.push({title,snippet,url,date:cmExtractDate(snippet)});}return out;}
function cmParseDuck(html){const out=[];const re=/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;let m;
  while((m=re.exec(String(html||"")))&&out.length<5){let url=cmDecode(m[1]);const u=url.match(/[?&]uddg=([^&]+)/);
  if(u){try{url=decodeURIComponent(u[1]);}catch{}}if(url.startsWith("//"))url="https:"+url;
  const title=cmStrip(m[2]),snippet=cmStrip(m[3]);if(title&&snippet)out.push({title,snippet,url,date:cmExtractDate(snippet)});}return out;}
function cmWiki(data,code){const out=[];if(data&&data.query&&data.query.pages){
  for(const page of Object.values(data.query.pages).sort((a,b)=>(a.index||0)-(b.index||0)).slice(0,3)){
  if(page&&page.title&&page.extract)out.push({title:page.title,snippet:String(page.extract).replace(/\s+/g," ").trim().slice(0,700),
  url:`https://${code}.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g,"_"))}`,date:""});}}return out;}
async function cmPageEvidence(url){const html=await cmFetchText(url,2500);if(!html)return "";
  const clean=html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ")
  .replace(/<nav[\s\S]*?<\/nav>/gi," ").replace(/<header[\s\S]*?<\/header>/gi," ").replace(/<footer[\s\S]*?<\/footer>/gi," ");
  const paras=[...clean.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>cmStrip(m[1])).filter(t=>t.length>60);
  return (paras.slice(0,4).join(" ")||cmStrip(clean)).slice(0,1100);}
async function trustedFactSearch(question){
  const primary=cmSearchQuery(question);if(!primary)return{results:[]};
  const trusted=`${primary} (site:gov.in OR site:nic.in OR site:britannica.com)`;
  const wiki=(code,q)=>`https://${code}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=3&gsrnamespace=0&prop=extracts&exintro=1&explaintext=1&exchars=700&exlimit=3&redirects=1&format=json&origin=*`;
  const [brave,braveT,duck,duckT,wikiEn,wikiHi]=await Promise.all([
    cmFetchText(`https://search.brave.com/search?q=${encodeURIComponent(primary)}&source=web`,2800),
    cmFetchText(`https://search.brave.com/search?q=${encodeURIComponent(trusted)}&source=web`,2800),
    cmFetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(primary)}&kl=in-en`,2500),
    cmFetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(trusted)}&kl=in-en`,2500),
    cmFetchJson(wiki("en",primary)),cmFetchJson(wiki("hi",question))]);
  const collected=[...cmParseBrave(braveT),...cmParseBrave(brave),...cmParseDuck(duckT),...cmParseDuck(duck),...cmWiki(wikiEn,"en"),...cmWiki(wikiHi,"hi")];
  const tokens=primary.toLowerCase().split(/\s+/).filter(w=>w.length>2);
  const scored=collected.map(item=>{const hay=`${item.title} ${item.snippet}`.toLowerCase();
    const rel=tokens.reduce((n,t)=>n+(hay.includes(t)?1:0),0);
    return{item,score:rel*20+cmTrustedScore(item.url)};}).sort((a,b)=>b.score-a.score);
  const seen=new Set(),results=[];
  for(const{item}of scored){const key=item.title.toLowerCase()+"|"+item.snippet.slice(0,80).toLowerCase();
    if(seen.has(key))continue;seen.add(key);
    results.push({...item,snippet:item.snippet.replace(/\s+/g," ").trim().slice(0,700)});
    if(results.length>=6)break;}
  // Sabse trusted 2 page kholkar asal text — sirf snippet nahi.
  const top=results.filter(r=>r.url&&cmTrustedScore(r.url)>=65&&!cmHost(r.url).endsWith("wikipedia.org")).slice(0,2);
  await Promise.all(top.map(async r=>{const ev=await cmPageEvidence(r.url);
    if(ev&&ev.length>r.snippet.length){r.snippet=ev.slice(0,900);r.date=r.date||cmExtractDate(ev);}}));
  return{results};}
function cmFactBlock(found){
  const today=new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long",year:"numeric"});
  if(found&&found.results&&found.results.length){
    const lines=found.results.slice(0,5).map((r,i)=>`${i+1}. [${cmHost(r.url)||"internet"}${r.date?", "+r.date:""}] ${r.title} — ${String(r.snippet).slice(0,650)}`).join("\n");
    return `\n\nFACT-CHECKED INTERNET INFORMATION (aaj ${today}). Neeche trusted sources (sarkari/official, Britannica, Wikipedia, bharosemand news) se check ki gayi jaankari hai. Jawab SIRF isi jaankari aur upar diye pakke tathyon se do; isse bahar ka naam/date/number mat banao. Sources alag baat kahen to saaf kaho jaankari mein farak hai aur sarkari/official wali baat rakho. Taaza baat ho to date batao. Jawab mein source ka naam, URL ya source list MAT likho — sirf saaf jawab, exam style chhote Hindi points mein. Jitne sawal/points mange hon bilkul utne hi numbered do.\n${lines}`;}
  return `\n\nTrusted internet sources par pakki jaankari nahi mili (aaj ${today}). Andaza bilkul mat lagao, galat naam/date/number mat banao. Upar pakke tathyon mein jawab ho to wahi do, warna saaf chhota kaho: pakki jaankari nahi mili, sawal thoda saaf karke poochho. Source list mat likho.`;}
function cmNeedsFactCheck(question,context,knownAnswer,englishSubject){
  if(knownAnswer)return false;
  const q=String(question||"");
  if(/^\s*(hi|hello|namaste|thanks|dhanyavaad|धन्यवाद)\b/i.test(q))return false;
  // Ganit/reasoning hisaab aur English grammar: search nahi, hal karo.
  if(!context&&/[0-9]/.test(q)&&/(%|\+|-|\*|\/|×|÷|=|pratishat|प्रतिशत|byaaj|ब्याज|labh|लाभ|hani|हानि|ausat|औसत|anupaat|अनुपात)/i.test(q))return false;
  if(englishSubject&&/(grammar|tense|synonym|antonym|spelling|preposition|article|voice|narration)/i.test(q))return false;
  return true;}

async function handleAsk(request, env) {
  const t0 = Date.now();
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Question not received — please try again." }); }
  const question = cleanText(body.question, 1500);
  if (!question) return json({ ok: false, error: "Write your question." });
  if (!env.AI) {
    return json({ ok: false, error: "AI server setting (AI binding) is pending — add the AI binding in Cloudflare." });
  }
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await bumpCounter(`ask-ip/${day}/${ip}`, ASK_IP_DAILY_CAP))) {
    return json({ ok: false, error: "Today's AI question limit is complete — ask again tomorrow. See the solution in the Topic information." });
  }
  if (!(await bumpCounter(`ask-all/${day}`, ASK_DAILY_CAP))) {
    return json({ ok: false, error: "Today's free AI limit is complete — it will work again tomorrow morning. See the solution in the Topic information." });
  }
  const options = Array.isArray(body.options) ? body.options.slice(0, 6).map((o) => cleanText(o, 200)) : [];
  const knownAnswer = cleanText(body.knownAnswer, 500);
  const chapter = cleanText(body.chapter, 200);
  const context = cleanText(body.context, 1200);
  const englishSubject = cleanText(body.subject, 60) === "english";
  // Final batch (QA 2027-01-03): galat tathya (Haryana rajya pashu
  // "bhainsa"; sahi kaala hiran) + 18-23s. Ab: tez model, ~350 token,
  // chhota prompt, jaane-pehchane Haryana tathya guard, aur "pakka na
  // ho to bolo, gado mat" wala sakht niyam.
  const wantsHaryanaFacts = /haryana|हरियाणा|राज्य|state (animal|bird|flower|tree|dance|sport)|पशु|पक्षी|राजधानी|capital/i
    .test(question + " " + chapter + " " + context);
  const factsGuard = wantsHaryanaFacts
    ? "पक्के हरियाणा तथ्य (इनसे अलग मत लिखो): राज्य पशु = काला हिरण (Blackbuck); राज्य पक्षी = काला तीतर (Black Francolin); राज्य फूल = कमल (Lotus); राज्य वृक्ष = पीपल (Peepal); राज्य नृत्य = सांग (Saang); राज्य खेल = कुश्ती (Wrestling); राजधानी = चंडीगढ़; गठन = 1 नवंबर 1966; पहले मुख्यमंत्री = भगवत दयाल शर्मा; ज़िले = 23 (हांसी 23वाँ ज़िला, 22 दिसंबर 2025 को अधिसूचित)।"
    : "";
  const factCheck = cmNeedsFactCheck(question, context, knownAnswer, englishSubject);
  const found = factCheck ? await trustedFactSearch(question + (chapter ? " " + chapter : "")) : null;
  const system = [
    "तुम हरियाणा (HSSC/CET/Police), SSC CGL और हरियाणा GK के अनुभवी शिक्षक हो।",
    englishSubject
      ? "Answer in easy English, short steps, with an example. Difficult English words may get Hindi meaning in brackets."
      : "आसान हिंदी (Devanagari) में जवाब दो, मुश्किल शब्द का English अर्थ कोष्ठक में, जैसे प्रतिशत (Percentage)।",
    context
      ? "विद्यार्थी इसी page/topic पर है। विषय को कहानी की तरह बहते paragraphs में समझाओ, point-wise नहीं, 'परीक्षा में महत्वपूर्ण' जैसी बातें नहीं। अंत में '📝 सारांश (Summary):' छोटे points में और उसी में '⚡ छोटी तरकीब (Short Trick):'। आख़िर में एक पंक्ति: और confusion हो तो mic दबाकर या लिखकर पूछो।"
      : "पहले सही उत्तर एक पंक्ति में, फिर छोटे चरणों में हल, अंत में '⚡ छोटी तरकीब (Short Trick):'।",
    factsGuard,
    factCheck ? cmFactBlock(found) : "",
    "सख़्त नियम: जवाब छोटा रखो। गणना जाँचकर लिखो। आम GK (राज्य पशु/पक्षी, राजधानी, पहला/सबसे बड़ा) में ख़ास ध्यान दो। जो पक्का न हो, साफ़ कहो 'यह पक्का नहीं है' — अंदाज़ा या गढ़ा हुआ तथ्य बिल्कुल नहीं।",
  ].filter(Boolean).join("\n");
  const user = [
    context ? `Page/topic: ${context}` : "",
    chapter ? `अध्याय: ${chapter}` : "",
    `प्रश्न: ${question}`,
    options.length ? `विकल्प: ${options.map((o, i) => `${"ABCD"[i] || i + 1}. ${o}`).join("  ")}` : "",
    knownAnswer ? `सही उत्तर (जाँचा हुआ): ${knownAnswer} — हल इसी तक पहुँचे, बदलो मत।` : "",
  ].filter(Boolean).join("\n");
  try {
    // Topic-kahani (context) ko thoda zyada token, roz ka sawal ~350.
    const made = await aiTextInfo(env, FAST_MODEL, system, user,
      context ? 550 : 350, { temperature: factCheck ? 0.15 : 0.2, fallbackModel: ASK_MODEL });
    let answer = made.text;
    if (!englishSubject) answer = (await toDevanagari(env, answer, 350)).text;
    return json({
      ok: true, answer: answer.slice(0, 6000), model: made.model,
      timingMs: { total: Date.now() - t0 },
    });
  } catch {
    return json({ ok: false, error: "AI could not answer — today's free limit may be complete, please try again tomorrow morning." });
  }
}


// ---------------- AI Teacher bhasha (language) ----------------
// Student jo bhasha chune, teacher usi mein bole: lesson ki boli hui
// script ka anuvaad Workers AI se. Tathya/sankhya/naam nahi badalte.
const LESSON_LANGS = {
  haryanvi: "Haryanvi boli in Devanagari script (asli Haryanvi shabd: म्हारा, थाम, क्यूंकर, होवै सै, करै सै, गाम; shudh Hindi nahi)",
  punjabi: "Punjabi in Gurmukhi script",
  english: "simple easy English",
  marathi: "Marathi in Devanagari script",
  bengali: "Bengali in Bengali script",
  gujarati: "Gujarati in Gujarati script",
  urdu: "Urdu in Urdu script",
  tamil: "Tamil in Tamil script",
  telugu: "Telugu in Telugu script",
  kannada: "Kannada in Kannada script",
  malayalam: "Malayalam in Malayalam script",
  odia: "Odia in Odia script",
  assamese: "Assamese in Assamese script",
};
async function handleTranslateLesson(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Lesson not received — please try again." }); }
  const target = LESSON_LANGS[body.language];
  const slidesIn = Array.isArray(body.slides) ? body.slides.slice(0, 4) : [];
  if (!target || slidesIn.length === 0) return json({ ok: false, error: "Language or lesson missing." });
  if (!env.AI) return json({ ok: false, error: "AI server setting (AI binding) is pending — add the AI binding in Cloudflare." });
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await bumpCounter(`translate-ip/${day}/${ip}`, 120))) {
    return json({ ok: false, error: "Today's translation limit is complete — teacher will explain in Hindi today, try the language again tomorrow." });
  }
  if (!(await bumpCounter(`translate-all/${day}`, 900))) {
    return json({ ok: false, error: "Today's free AI limit is complete — teacher will explain in Hindi today." });
  }
  const teacherName = cleanText(body.teacherName, 80);
  const numbered = slidesIn.map((sl, i) => {
    const sentences = Array.isArray(sl.sentences) ? sl.sentences.slice(0, 28) : [];
    const board = Array.isArray(sl.boardLines) ? sl.boardLines.slice(0, 8) : [];
    return `SLIDE ${i + 1} HEADING: ${cleanText(sl.heading, 200)}\n` +
      sentences.map((s, j) => `${i + 1}.${j + 1} ${cleanText(s, 900)}`).join("\n") +
      (board.length ? `\nSLIDE ${i + 1} SHORT LINES (chhoti lines, utni hi rakho):\n` +
        board.map((b, j) => `B${i + 1}.${j + 1} ${cleanText(String(b), 200)}`).join("\n") : "");
  }).join("\n\n");
  const system = [
    `Tum ek tutor ho jo seedha topic samjhata hai. Di gayi Hindi lesson script ko ${target} mein dobara bolo, jaise wahi tutor usi bhasha mein topic samjha raha ho.`,
    "Bhasha bilkul aasan, chhote-chhote vakya — seedha samajh aaye aur yaad ho jaye. Har slide ki heading aur har numbered line ka anuvaad karo; utni hi slides aur utni hi lines, kram wahi. Tathya, sankhya, saal, naam, sutra aur sahi uttar bilkul mat badlo. Teacher apne padhane ke tareeke ke baare mein kuch na bole — board par likhne ya padhkar sunane jaisi meta line anuvaad mein bilkul na aaye; har line seedha topic ki baat kare.",
    teacherName ? `Teacher ka naam "${teacherName}" waisa hi rakho.` : "",
    'Jawab sirf JSON mein do, is roop mein: {"slides":[{"heading":"...","sentences":["...","..."],"boardLines":["..."]}]} — JSON ke alawa kuch mat likho.',
  ].filter(Boolean).join("\n");
  try {
    const text = await aiText(env, ASK_MODEL, system, numbered, 2600);
    const parsed = parseAiJson(text);
    if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length !== slidesIn.length) {
      return json({ ok: false, error: "Translation could not be completed — please try again." });
    }
    const slides = parsed.slides.map((sl, i) => {
      const want = Array.isArray(slidesIn[i].sentences) ? slidesIn[i].sentences.length : 0;
      const sentences = (Array.isArray(sl.sentences) ? sl.sentences : [])
        .map((s) => cleanText(String(s), 900)).filter(Boolean);
      while (sentences.length < want) sentences.push(cleanText(String(slidesIn[i].sentences[sentences.length] || ""), 900));
      const wantBoard = Array.isArray(slidesIn[i].boardLines) ? slidesIn[i].boardLines.length : 0;
      const boardLines = (Array.isArray(sl.boardLines) ? sl.boardLines : [])
        .map((b) => cleanText(String(b), 300)).filter(Boolean);
      while (boardLines.length < wantBoard) boardLines.push(cleanText(String(slidesIn[i].boardLines[boardLines.length] || ""), 300));
      return {
        heading: cleanText(String(sl.heading || ""), 300) || cleanText(slidesIn[i].heading, 200),
        sentences: sentences.slice(0, want),
        boardLines: boardLines.slice(0, wantBoard),
      };
    });
    return json({ ok: true, slides });
  } catch {
    return json({ ok: false, error: "Translation could not be completed — today's free limit may be complete, please try again tomorrow morning." });
  }
}

// ---------------- Bot: official site padhna ----------------
function stripHtml(html) {
  return html
    .slice(0, 90000)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4500);
}
async function fetchSource(source) {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "CompetitionMasterBot/1.0 (official exam notice check)" },
      signal: AbortSignal.timeout(12000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const text = stripHtml(await res.text());
    return text.length > 200 ? { ...source, text } : null;
  } catch { return null; }
}

function sanitizeNotice(item, source) {
  if (!item || typeof item !== "object") return null;
  const title = cleanText(item.title, 300);
  if (title.length < 3) return null;
  const status = STATUSES.includes(item.status) ? item.status : "tentative";
  return {
    key: slugify(cleanText(item.key, 90) || `${source.group}-${title}`),
    section: source.section,
    group: source.group,
    title,
    advt: cleanText(item.advt, 200) || null,
    highlight: item.highlight === true,
    status,
    notice: cleanText(item.notice, 500) || "आधिकारिक वेबसाइट पर जानकारी देखें।",
    formLast: cleanText(item.formLast, 500) || "आवेदन पत्र (Form) की अंतिम तिथि आधिकारिक साइट पर देखें।",
    admitCard: cleanText(item.admitCard, 500) || "प्रवेश पत्र (Admit Card) की घोषणा अभी नहीं मिली।",
    exam: cleanText(item.exam, 700) || "परीक्षा तिथि घोषित नहीं मिली।",
    siteName: source.siteName,
    siteUrl: isOfficialUrl(cleanText(item.siteUrl, 500)) ? cleanText(item.siteUrl, 500) : source.url,
  };
}
function sanitizeCalendar(item, source) {
  if (!item || typeof item !== "object") return null;
  const title = cleanText(item.title, 300);
  const startDate = cleanText(item.startDate, 10);
  if (title.length < 3 || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return null;
  return {
    key: slugify(cleanText(item.key, 90) || `cal-${startDate}-${source.group}-${title}`),
    section: source.section,
    group: source.group,
    dateLabel: cleanText(item.dateLabel, 120) || startDate,
    startDate,
    title,
    advt: cleanText(item.advt, 200) || null,
    highlight: item.highlight === true,
    tentative: item.tentative !== false,
    status: STATUSES.includes(item.status) ? item.status : "tentative",
    siteName: source.siteName,
    siteUrl: isOfficialUrl(cleanText(item.siteUrl, 500)) ? cleanText(item.siteUrl, 500) : source.url,
  };
}

async function runExamBot(env) {
  const state = await kvGet(env, "botState", {});
  const cursor = Number(state.examCursor) || 0;
  const batch = [];
  for (let i = 0; i < 6; i++) batch.push(EXAM_SOURCES[(cursor + i) % EXAM_SOURCES.length]);
  const pages = (await Promise.all(batch.map(fetchSource))).filter(Boolean);
  if (pages.length === 0) return { ok: false, message: "Official websites did not open — information is unchanged." };
  const system = [
    "तुम परीक्षा सूचना निकालने वाले सहायक हो। नीचे आधिकारिक वेबसाइटों का text है।",
    "सिर्फ़ text में सच में मौजूद भर्ती/परीक्षा सूचना निकालो — कुछ भी गढ़ो मत। तिथि पक्की न हो तो tentative लिखो।",
    "जवाब सिर्फ़ JSON में दो, कोई और शब्द नहीं: {\"notices\":[{\"key\":\"slug\",\"title\":\"हिंदी पहले (English bracket)\",\"advt\":\"\",\"highlight\":false,\"status\":\"form_open|form_closed|admit_card|exam_soon|exam_running|exam_done|result_out|tentative\",\"notice\":\"\",\"formLast\":\"\",\"admitCard\":\"\",\"exam\":\"\",\"siteUrl\":\"\"}],\"calendar\":[{\"key\":\"slug\",\"dateLabel\":\"हिंदी तिथि (English date)\",\"startDate\":\"YYYY-MM-DD\",\"title\":\"\",\"advt\":\"\",\"highlight\":false,\"tentative\":true,\"status\":\"tentative\",\"siteUrl\":\"\"}]}",
    "हर item के साथ source का क्रमांक (sourceIndex) भी दो ताकि पता चले किस site से आया। ज़्यादा से ज़्यादा 12 notices और 12 calendar।",
  ].join("\n");
  const user = pages.map((p, i) => `--- sourceIndex ${i}: ${p.siteName} (${p.url}) ---\n${p.text}`).join("\n\n");
  let parsed;
  try {
    parsed = parseAiJson(await aiText(env, BOT_MODEL, system, user, 2200));
  } catch { parsed = null; }
  if (!parsed) return { ok: false, message: "AI check did not complete — information is unchanged." };
  const data = await kvGet(env, "examData", SEED_EXAM);
  const notices = Array.isArray(data.notices) ? data.notices : [];
  const calendar = Array.isArray(data.calendar) ? data.calendar : [];
  let saved = 0;
  for (const item of Array.isArray(parsed.notices) ? parsed.notices.slice(0, 12) : []) {
    const source = pages[Number(item && item.sourceIndex)] || pages[0];
    const clean = sanitizeNotice(item, source);
    if (!clean) continue;
    const idx = notices.findIndex((n) => n.key === clean.key);
    if (idx >= 0) notices[idx] = { ...notices[idx], ...clean };
    else notices.push(clean);
    saved++;
  }
  for (const item of Array.isArray(parsed.calendar) ? parsed.calendar.slice(0, 12) : []) {
    const source = pages[Number(item && item.sourceIndex)] || pages[0];
    const clean = sanitizeCalendar(item, source);
    if (!clean) continue;
    const idx = calendar.findIndex((c) => c.key === clean.key);
    if (idx >= 0) calendar[idx] = { ...calendar[idx], ...clean };
    else calendar.push(clean);
    saved++;
  }
  const now = new Date().toISOString();
  const next = {
    notices: notices.slice(0, 140),
    calendar: calendar.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate))).slice(0, 90),
    lastCheckedAt: now,
    syllabusLastCheckedAt: data.syllabusLastCheckedAt || null,
  };
  await kvPut(env, "examData", next);
  await kvPut(env, "botState", { ...state, examCursor: (cursor + 6) % EXAM_SOURCES.length, examLast: now });
  return { ok: true, message: `Check done — saw ${pages.length} official websites, ${saved} information saved/updated.` };
}

async function runSyllabusBot(env) {
  const pages = (await Promise.all(SYLLABUS_SOURCES.map(fetchSource))).filter(Boolean);
  if (pages.length === 0) return { ok: false, message: "Official websites did not open — Syllabus is unchanged." };
  const system = [
    "तुम syllabus बदलाव निकालने वाले सहायक हो। नीचे आधिकारिक वेबसाइटों का text है।",
    "सिर्फ़ वही बदलाव निकालो जो text में साफ़ लिखा हो (पुराना → नया)। बदलाव न मिले तो खाली सूची दो — कुछ गढ़ो मत।",
    "जवाब सिर्फ़ JSON: {\"changes\":[{\"key\":\"slug\",\"subject\":\"haryana|math|reasoning|english|computer|science|india|all\",\"title\":\"हिंदी पहले (English)\",\"oldText\":\"पुराना\",\"newText\":\"नया\",\"sourceIndex\":0,\"effectiveLabel\":\"\"}]}",
  ].join("\n");
  const user = pages.map((p, i) => `--- sourceIndex ${i}: ${p.siteName} (${p.url}) ---\n${p.text}`).join("\n\n");
  let parsed;
  try { parsed = parseAiJson(await aiText(env, BOT_MODEL, system, user, 1200)); } catch { parsed = null; }
  if (!parsed) return { ok: false, message: "Syllabus check did not complete — unchanged." };
  const current = await kvGet(env, "syllabus", { changes: [], syllabusLastCheckedAt: null });
  const changes = Array.isArray(current.changes) ? current.changes : [];
  let saved = 0;
  for (const item of Array.isArray(parsed.changes) ? parsed.changes.slice(0, 10) : []) {
    if (!item || typeof item !== "object") continue;
    const source = pages[Number(item.sourceIndex)] || pages[0];
    const title = cleanText(item.title, 300);
    const oldText = cleanText(item.oldText, 700);
    const newText = cleanText(item.newText, 700);
    if (!title || !oldText || !newText) continue;
    const clean = {
      key: slugify(cleanText(item.key, 90) || title),
      subject: ["haryana", "math", "reasoning", "english", "computer", "science", "india", "all"].includes(item.subject) ? item.subject : "all",
      title, oldText, newText,
      sourceName: source.siteName, sourceUrl: source.url,
      effectiveLabel: cleanText(item.effectiveLabel, 200) || null,
      updatedAt: new Date().toISOString(),
    };
    const idx = changes.findIndex((c) => c.key === clean.key);
    if (idx >= 0) changes[idx] = clean; else changes.unshift(clean);
    saved++;
  }
  const now = new Date().toISOString();
  await kvPut(env, "syllabus", { changes: changes.slice(0, 60), syllabusLastCheckedAt: now });
  const exam = await kvGet(env, "examData", SEED_EXAM);
  await kvPut(env, "examData", { ...exam, syllabusLastCheckedAt: now });
  return { ok: true, message: saved ? `Syllabus check done — ${saved} changes saved.` : "Syllabus check done — no new official change found." };
}

async function runSuggestionBot(env) {
  const suggestions = await kvGet(env, "suggestions", []);
  const pending = suggestions.filter((s) => s.status === "pending").slice(0, 10);
  if (pending.length === 0) return { ok: true, message: "No new Suggestions to check." };
  const system = [
    "तुम सुझाव जाँचने वाले शिक्षक हो। हर सुझाव के लिए फैसला दो: सही और ज़रूरी हो तो applied और topic में जोड़ने के 3-5 आसान हिंदी बिंदु; गलत/बेकार/अस्पष्ट हो तो skipped और साफ़ कारण।",
    "जो बात पक्की न हो उसे applied मत करो। जानकारी अपने शब्दों में लिखो, किसी book/site से शब्दशः copy मत करो।",
    "जवाब सिर्फ़ JSON: {\"decisions\":[{\"id\":1,\"status\":\"applied|skipped\",\"note\":\"\",\"additionTitle\":\"\",\"points\":[\"\"]}]}",
  ].join("\n");
  const user = pending.map((s) => `id ${s.id} | subject ${s.subject} | topic ${s.topicTitle || "-"} | kind ${s.kind}\n${cleanText(s.text, 1000)}`).join("\n\n");
  let parsed;
  try { parsed = parseAiJson(await aiText(env, BOT_MODEL, system, user, 1800)); } catch { parsed = null; }
  if (!parsed || !Array.isArray(parsed.decisions)) return { ok: false, message: "Suggestion check did not complete — will try again." };
  const additions = await kvGet(env, "additions", []);
  let done = 0;
  for (const decision of parsed.decisions.slice(0, 10)) {
    const target = suggestions.find((s) => s.id === Number(decision && decision.id) && s.status === "pending");
    if (!target) continue;
    const applied = decision.status === "applied";
    target.status = applied ? "applied" : "skipped";
    target.botNote = cleanText(decision.note, 500) || (applied ? "जानकारी जोड़ दी गई।" : "यह सुझाव लागू नहीं हुआ।");
    target.processedAt = new Date().toISOString();
    if (applied && target.topicId) {
      const points = (Array.isArray(decision.points) ? decision.points : []).map((p) => cleanText(p, 500)).filter(Boolean).slice(0, 7);
      if (points.length) {
        const addition = {
          key: slugify(`suggestion-${target.id}-${decision.additionTitle || target.topicTitle || "jankari"}`),
          subject: target.subject, topicId: target.topicId,
          title: cleanText(decision.additionTitle, 300) || "सुझाव से जुड़ी जानकारी",
          kind: "fact", points, sourceName: null, sourceUrl: null,
          origin: "suggestion", createdAt: new Date().toISOString(),
        };
        additions.push(addition);
        target.appliedAdditions = [{ title: addition.title, points }];
      }
    }
    done++;
  }
  await kvPut(env, "suggestions", suggestions.slice(0, 300));
  await kvPut(env, "additions", additions.slice(0, 400));
  return { ok: true, message: `Suggestion check done — decisions on ${done} Suggestions.` };
}

async function runBot(env, kind, force) {
  if (!env.AI) return { ok: false, started: false, message: "Bot setting (AI binding) is pending — add the AI binding in Cloudflare." };
  if (!env.CM_KV) return { ok: false, started: false, message: "Bot setting (CM_KV storage) is pending — add the KV binding in Cloudflare." };
  const state = await kvGet(env, "botState", {});
  const lastKey = kind === "exam" ? "examLast" : kind === "syllabus" ? "syllabusLast" : "suggLast";
  const last = state[lastKey] ? Date.parse(state[lastKey]) : 0;
  if (!force && Date.now() - last < 6 * 60 * 60 * 1000) {
    return { ok: true, started: false, message: "A check just finished — look again in a little while." };
  }
  const result = kind === "exam" ? await runExamBot(env)
    : kind === "syllabus" ? await runSyllabusBot(env)
    : await runSuggestionBot(env);
  if (result.ok) {
    const fresh = await kvGet(env, "botState", {});
    await kvPut(env, "botState", { ...fresh, [lastKey]: new Date().toISOString() });
  }
  return { ok: result.ok, started: result.ok, message: result.message };
}


// ---------------- Google Login ----------------
// App Google button se ID token bhejta hai; yahan Google ke tokeninfo
// se uski jaanch (signature, expiry, audience) hoti hai. Sahi ho to
// email/name app ko milta hai aur profile phone mein banti hai.
// Google tak pahuncha na jaye to 502 — app tab local decode se login
// kar leta hai, login rukta nahi.
async function handleGoogleLogin(request) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Google Login failed — please try again." }); }
  const idToken = cleanText(body.idToken, 4000);
  if (idToken.length < 10) return json({ ok: false, error: "Google Login failed — please try again." });
  let info;
  try {
    const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: idToken }),
    });
    if (!res.ok) return json({ ok: false, error: "Google Login failed — please try again." });
    info = await res.json();
  } catch {
    return json({ ok: false, error: "Google Login check failed." }, 502);
  }
  const email = cleanText(info.email, 200).toLowerCase();
  const verified = info.email_verified === true || info.email_verified === "true";
  const notExpired = Number(info.exp || 0) * 1000 > Date.now();
  const issuerOk = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
  if (info.aud !== GOOGLE_CLIENT_ID || !issuerOk || !verified || !email || !notExpired) {
    return json({ ok: false, error: "Google Login failed — please try again." });
  }
  return json({ ok: true, email, name: cleanText(info.name, 120) });
}

// ---------------- API ----------------
function originAllowed(request) {
  // APK ke andar embedded app (2027-01-03): Origin "null" aata hai,
  // app apna X-CM-App header bhejta hai. Quota caps waise hi rahenge.
  if (request.headers.get("X-CM-App")) return true;
  const origin = request.headers.get("Origin");
  // Browser POST par Origin hamesha bhejta hai; bina Origin wala
  // quota khane wala request roko.
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    const self = new URL(request.url).hostname.toLowerCase();
    return host === self || host === "localhost" || host === "127.0.0.1";
  } catch { return false; }
}

async function handleApi(request, env, ctx, url) {
  const path = url.pathname;
  if (request.method === "GET" && path === "/api/health") {
    return json({ ok: true, ai: !!env.AI, kv: !!env.CM_KV, googleLogin: true, server: "competition-master-free", version: "cm-2027-01-03-factcheck1" });
  }
  if (request.method === "OPTIONS") return json({ ok: true });
  if (request.method === "POST" && !originAllowed(request)) {
    return json({ ok: false, error: "Not allowed." }, 403);
  }
  if (request.method === "POST" && path === "/api/google-login") return handleGoogleLogin(request);
  if (request.method === "POST" && path === "/api/tts") return handleTts(request, env);
  if (request.method === "GET" && path === "/api/tts") return json({ ok: true, route: "tts", version: "awaaz-v2" });
  if (request.method === "POST" && path === "/api/transcribe") return handleTranscribe(request, env);
  if (request.method === "POST" && path === "/api/ask") return handleAsk(request, env);
  if (request.method === "POST" && path === "/api/ask-image") return handleAskImage(request, env);
  if (request.method === "POST" && path === "/api/translate-lesson") return handleTranslateLesson(request, env);
  if (request.method === "GET" && path === "/api/exam-data") {
    const data = await kvGet(env, "examData", SEED_EXAM);
    // Cron न हो (Pages) तो app खुलने पर पुरानी जानकारी खुद जाँच ले।
    const last = data.lastCheckedAt ? Date.parse(data.lastCheckedAt) : 0;
    if (env.AI && env.CM_KV && Date.now() - last > 26 * 60 * 60 * 1000) {
      ctx.waitUntil(runBot(env, "exam", false).catch(() => {}));
    }
    return json(data);
  }
  if (request.method === "GET" && path === "/api/syllabus-changes") {
    return json(await kvGet(env, "syllabus", { changes: [], syllabusLastCheckedAt: null }));
  }
  if (request.method === "GET" && path === "/api/videos") {
    const subject = url.searchParams.get("subject") || "";
    const stored = await kvGet(env, "videos", null);
    // Seed videos hamesha shamil rahen (naye package ke video purane
    // KV data ke kaaran chhup na jayein); bot ke jode video bhi rahen.
    const byKey = new Map(SEED_VIDEOS.map((v) => [v.key, v]));
    if (Array.isArray(stored)) for (const v of stored) if (v && v.key) byKey.set(v.key, v);
    const youtube = [...byKey.values()]
      .filter((v) => v.subject === subject)
      .map(({ subject: _s, ...rest }) => ({ ...rest, kind: "youtube", url: null, developer: false }));
    // Developer ke upload kiye video sabse upar.
    const devList = await kvGet(env, "devVideos", []);
    const dev = (Array.isArray(devList) ? devList : [])
      .filter((v) => v && v.subject === subject)
      .map((v) => {
        const out = devVideoOut(v);
        return {
          key: out.id, topicId: out.topicId, topicTitle: out.topicTitle,
          title: out.title, kind: out.kind, youtubeId: out.youtubeId, url: out.url,
          channel: "Competition Master", developer: true, createdAt: out.createdAt,
        };
      });
    return json({ videos: [...dev, ...youtube] });
  }
  if (request.method === "GET" && path === "/api/dev/status") {
    return json({ configured: await devCodeConfigured(env) });
  }
  if (request.method === "GET" && path.startsWith("/api/dev-videos/file/")) {
    return handleDevVideoFile(request, env, path.slice("/api/dev-videos/file/".length));
  }
  if (request.method === "POST" && path === "/api/dev/verify") {
    let body = {};
    try { body = await request.json(); } catch { /* code khali */ }
    return json({ ok: await devCodeOk(env, request, body.code), configured: await devCodeConfigured(env) });
  }
  if (request.method === "POST" && path === "/api/dev/change-code") {
    return handleDevCodeChange(request, env);
  }
  if (request.method === "POST" && path === "/api/dev-videos/list") {
    let body = {};
    try { body = await request.json(); } catch { /* code khali */ }
    if (!(await devCodeOk(env, request, body.code))) return json({ isDeveloper: false, videos: [] });
    const list = await kvGet(env, "devVideos", []);
    return json({ isDeveloper: true, videos: (Array.isArray(list) ? list : []).map(devVideoOut) });
  }
  if (request.method === "POST" && path === "/api/dev-videos") {
    return handleDevVideoUpload(request, env);
  }
  if (request.method === "POST" && path === "/api/dev-videos/delete") {
    let body = {};
    try { body = await request.json(); } catch { /* code khali */ }
    if (!(await devCodeOk(env, request, body.code))) {
      return json({ ok: false, error: "Ye option sirf developer ke liye hai — video delete nahi hua." });
    }
    const id = cleanText(body.id, 80);
    const list = await kvGet(env, "devVideos", []);
    const entry = (Array.isArray(list) ? list : []).find((v) => v && v.id === id);
    if (!entry) return json({ ok: false, error: "Video nahi mila — list refresh karke phir try karo." });
    if (entry.kind === "file" && env.CM_KV) {
      try { await env.CM_KV.delete(`devVideoFile/${id}`); } catch { /* list se hatana mukhya hai */ }
    }
    await kvPut(env, "devVideos", list.filter((v) => v && v.id !== id));
    return json({ ok: true, error: null });
  }
  if (request.method === "GET" && path === "/api/topic-additions") {
    const subject = url.searchParams.get("subject") || "";
    const topicId = url.searchParams.get("topicId") || "";
    const additions = await kvGet(env, "additions", []);
    return json({ additions: additions.filter((a) => a.subject === subject && a.topicId === topicId).slice(0, 50) });
  }
  if (request.method === "POST" && path === "/api/suggestions") {
    let body;
    try { body = await request.json(); } catch { return json({ ok: false, message: "Suggestion not received." }); }
    const text = cleanText(body.text, 1000);
    if (text.length < 5) return json({ ok: false, message: "Write your Suggestion in a little more detail." });
    if (!env.CM_KV) return json({ ok: false, message: "Server storage (CM_KV) setting is pending." });
    const suggestions = await kvGet(env, "suggestions", []);
    const rawKey = cleanText(body.clientKey, 120);
    if (rawKey.length < 20) return json({ ok: false, message: "Identity not found — open the app again." });
    const clientKey = await hashClientKey(rawKey);
    if (suggestions.filter((s) => s.clientKey === clientKey && s.status === "pending").length >= 20) {
      return json({ ok: false, message: "You already have many Suggestions under review — send more after the bot processes them." });
    }
    const id = suggestions.reduce((m, s) => Math.max(m, Number(s.id) || 0), 0) + 1;
    suggestions.unshift({
      id, clientKey,
      subject: cleanText(body.subject, 40) || "general",
      topicId: cleanText(body.topicId, 120) || null,
      topicTitle: cleanText(body.topicTitle, 300) || null,
      kind: ["addition", "correction", "question", "other"].includes(body.kind) ? body.kind : "addition",
      text, status: "pending", botNote: null,
      createdAt: new Date().toISOString(), processedAt: null, appliedAdditions: [],
    });
    await kvPut(env, "suggestions", suggestions.slice(0, 300));
    return json({ ok: true, message: "Thank you, your Suggestion is received 🙏 The AI bot checks Suggestions daily — correct and useful information will be added." });
  }
  if (request.method === "GET" && path === "/api/suggestions") {
    // Pehchan header mein aati hai, URL mein nahi (email kabhi nahi).
    const rawKey = cleanText(request.headers.get("X-CM-Client") || "", 120);
    if (rawKey.length < 20) return json({ suggestions: [] });
    const clientKey = await hashClientKey(rawKey);
    const suggestions = await kvGet(env, "suggestions", []);
    return json({
      suggestions: suggestions.filter((s) => s.clientKey === clientKey).slice(0, 30)
        .map(({ clientKey: _c, topicId: _t, ...rest }) => rest),
    });
  }
  if (request.method === "POST" && path === "/api/bot/run") {
    let body = {};
    try { body = await request.json(); } catch { /* kind default */ }
    const kind = ["exam", "syllabus", "suggestions"].includes(body.kind) ? body.kind : "exam";
    const day = new Date().toISOString().slice(0, 10);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!(await bumpCounter(`bot-ip/${day}/${ip}`, 3))) {
      return json({ ok: true, started: false, message: "Checks run at fixed times — look again in a little while." });
    }
    return json(await runBot(env, kind, false));
  }
  return json({ ok: false, error: "This address was not found." }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env, ctx, url);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Competition Master server chal raha hai. App ki file (index.html) bhi upload karo.", {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  },
  // Workers Cron Triggers (free plan mein 5 tak). समय UTC में है:
  // 01:30 UTC = सुबह 7:00 IST (exam bot रोज़),
  // 02:30 UTC = सुबह 8:00 IST महीने की 1 व 16 तारीख़ (syllabus),
  // 03:30 UTC = सुबह 9:00 IST (sujhav bot रोज़)।
  async scheduled(event, env, ctx) {
    const cron = event.cron || "";
    if (cron.startsWith("30 2")) ctx.waitUntil(runBot(env, "syllabus", true));
    else if (cron.startsWith("30 3")) ctx.waitUntil(runBot(env, "suggestions", true));
    else ctx.waitUntil(runBot(env, "exam", true));
  },
};
