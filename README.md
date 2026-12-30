# Office Dashboard Community

A self-hosted bilingual office workspace by Aditya Narayan Swami. Each office runs a separate Apps Script deployment with its own Google account, private data, keys and optional services. No central account or shared backend.

**Start here.** Download the repository ZIP from GitHub’s Code menu, extract it, then open **Install.html** in desktop Chrome or Edge. Select the extracted folder. The helper reads the module list locally and provides three copy buttons. You can also build with Node.js below.

## Install in a new office

1. Use an office-controlled Google account. Create a **new blank private** Google Sheet named **My-Office** in My Drive. Keep just one empty tab. Do not use a shared drive or a production register.
2. Open Extensions → Apps Script. Replace Code.gs with the assembled Code.gs. Add HTML files named **Index** and **Entry** and replace their contents with the corresponding assembled HTML. Save all three. Use the V8 runtime. Do not paste individual source modules into the editor.
3. Reload the spreadsheet. Use Office Dashboard → **Set up new office**. Review the Google authorization request. If prompted, rerun setup after authorizing. Enter your office name. Setup moves the sheet into a new folder and creates the tabs and separate Dispatch, Approved knowledge and Fonts folders. The installer refuses populated workbooks. Never share the parent folder.
4. In the same menu choose **Generate host key**. Use your own unique name. Store the key privately. The workbook owner can manage host keys from this menu if locked out.
5. In Apps Script select Deploy → New deployment → Web app. Execute as the owner. Start with access limited to yourself. Open the deployed URL ending in /exec and activate with your host key.
6. Open **Host Controls → Manage connections**. Keep the defaults or supply your own resources below. If using separate records storage, configure it **before** inviting staff or creating records. Then set your letterhead in Orders → My Office. Add employees and file subjects before preparing attendance or orders.
7. Try a draft, a print preview and an empty dispatch listing with synthetic data. Create a test employee key and verify it in another browser. Choose the narrowest deployment audience that includes your team. Internet access without Google sign-in exposes the activation page and consumes owner quotas. Use it only if approved. Staff use individual keys, never the workbook or script editor.
8. For updates, back up the workbook and private settings. Replace the three assembled files in the same project, save and edit the existing deployment to a new version. Test with a separate installation first. Do not run setup again or overwrite Script Properties.

## Connections

| Module | Host action |
| --- | --- |
| Google Sheets | The bound sheet controls identities. By default it also stores records. Optionally paste a second blank private spreadsheet URL or ID once, owned by the same account. This initializes Office, Orders and Recipients there. It does not import existing rows or move historical data. |
| Dispatch | Select a root Drive folder and first year. Use one subfolder per year. The first upload creates missing storage. Existing Google Sheets must be named **Dispatch Entry - YYYY** with Dispatch Number, Name & Address, Purpose, Remark, File in A–E on the first tab. Give users appropriate Drive access to open signed files separately. |
| VC | Select a Google Sheet with a **RajVC Auto** tab. Row 1 is a header. A–O contain ID, reference, date, topic, level, start, end, department, host, chair, role, room, locations, participants, status. Use YYYY-MM-DD or DD/MM/YYYY. Optional **VC History** A–G contains ID, date, revision, status, eligibility reason, seen, row JSON. Optional **Telegram Messages** D–H contains kind, ID, date, revision, text. Blank room filter includes all. The feed is read-only. The upstream scheduler is separate. |
| OfficeGPT | Enable the Google Drive API for the Apps Script Cloud project for Drive search. Supply a Gemini API key and an available Gemini model ID from your provider. Restrict the key to that API. Only use a dedicated folder of approved public documents. Never select the office root or a parent of confidential records. Prompt history is saved. Relevant files, questions and attachments can go to Google. Web queries may reach Wikipedia, Google News and government sites. Review your provider terms and costs first. |
| Telegram | In Manage Telegram enter a dedicated BotFather token. Map employee and creator identities, have recipients start the bot using their own links and sync. The workbook owner can enable or disable weekday reminders via Office Dashboard → Configure daily reminders. The five-minute trigger checks from 11:30 AM IST with a one-hour retry window. Delivery depends on quotas and Telegram. |
| Fonts | Provide licensed TTFs in the chosen folder. Use the family name as filename, for example Kruti Dev 010.ttf or DevLys 010.ttf. One file per family, up to 2.5 MB. These files are served to activated browsers. Check redistribution rights before enabling. |
| Calendar and map | Rajasthan 2026–27 holiday dates and weekends are included. For scans, supply your own folder with YYYY-MM.webp files under 3 MB. Set a trusted embeddable HTTPS atlas URL to enable the dashboard map. The private map dataset and original calendar images are excluded. |
| Office defaults | Set block, district and attendance recipient. Edit the rest in My Office. Use File and Pratilipi Suchi for dispatch prefixes. Only register uploads consume numbers. |
| eMitra | Upload the office’s own Excel report. Select displayed columns via Host Controls. Hiding a field does not restrict employee access to it. |

Google Sheets, Drive, external requests, owner identity and optional trigger management use Apps Script authorization. The owner supplies all permissions. API quotas, provider fees, regional attendance formats and IST scheduling apply. No external service key is required for ordinary drafting.

## Optional GitHub Pages

Use the Apps Script link directly unless you need another front end. Each office should use a dedicated trusted GitHub Pages origin. Other scripts running on that origin can access the same browser storage.

1. Enter your origin in Host Controls → Manage connections → Publishing. Use https://your-account.github.io without a trailing slash or repository path.
2. In Install.html expand the optional launcher section. Enter your own /exec URL. Save index.html and site.js in a **separate** publishing repository. Publish those two files via Pages. The URL becomes public. Never include personal keys, workbook IDs, tokens or credentials in those files.
3. Check a fresh browser and a returning session. To disable embedding, clear the origin and remove the published launcher. This does not revoke sessions. Revoke those separately in Host Controls.

## Development

Use Node.js 20 or newer. No npm installation is required.

```sh
node build.mjs
node tests/install.mjs
```

Both build paths concatenate the files in modules.json in order. The generated dist folder is ignored. Keep the source modules in order because they share a script scope. Server functions ending in an underscore are internal. Add authenticated actions to the server router and enforce roles there. Keep deployment-specific values in Script Properties. Add UI to the corresponding client module. Entry.html handles activation and loading, Code.gs handles routing and storage, and Connections.gs validates the per-office settings.

Read [SECURITY.md](SECURITY.md) before rollout. Tests use simulated Google services. They cannot verify live permissions, phone printing or external delivery.

## License

Original project code is available under the [MIT License](LICENSE). Retain the copyright and permission notice. See [third-party notices](NOTICE.md) for bundled dependencies.
