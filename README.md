# Office Dashboard Community

A self-hosted bilingual office workspace by Aditya Narayan Swami. Each office runs a separate Apps Script deployment with its own Google account, private data, keys and optional services. No central account or shared backend.

**Start here.** Download the repository ZIP from GitHub’s Code menu, extract it, then open **Install.html** in desktop Chrome or Edge. Select the extracted folder. The helper reads the module list locally and provides three copy buttons. You can also build with Node.js below.

## Install in a new office

**Who signs in?** The office owner authorizes Google access. Staff can use only a personal dashboard key if the office permits anonymous access to the activation page. A standard Cloud project manages APIs and OAuth settings. The web app’s deployment settings determine whether visitors must sign in to Google. Neither linking a project nor publishing an OAuth app removes owner consent.

### 1. Prepare the private workbook

1. Use an office-controlled Google account. Create a new private Google Sheet named **My-Office** in My Drive. Keep one empty tab. Avoid shared drives and production registers.
2. Open **Extensions → Apps Script**. Name the script for your office. Replace Code.gs with the assembled Code.gs. Add two HTML files named **Index** and **Entry**. Replace their contents with the corresponding assembled HTML. Save all three with the V8 runtime. Keep this tab open. Complete the Cloud steps before running office setup.

### 2. Configure Google Cloud as the owner

These steps use a standard Cloud project so the office can manage the consent screen and enable APIs itself. Use the same owner account in Cloud Console and Apps Script.

1. **Create the project.** Open [New project](https://console.cloud.google.com/projectcreate). Choose your organization and location if applicable, enter a distinctive office name and create it. Select that project in the top bar. Under **IAM & Admin → Settings** copy the numeric **Project number**. The project ID, spreadsheet ID and Apps Script ID will not work here.
2. **Enable Drive.** In that project open [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) and click **Enable**. This installation uses Drive even without OfficeGPT. The core workbook uses the built-in SpreadsheetApp service. You do not need a separate Sheets API key, service account or custom OAuth client for this installation.
3. **Set up consent.** Open [Google Auth Platform](https://console.cloud.google.com/auth/overview) → **Get started**. Enter an identifiable app name, support email and contact address. Select the audience below, review the data policy and complete creation. For an existing configuration use Branding, Audience and Data Access.
   - **Internal** is available for eligible Workspace organizations. Choose it when all Google accounts authorizing this app belong to that organization.
   - **External** is the usual choice for personal Gmail. While in Testing, open **Audience → Test users → Add users** and add the deploying owner’s Google email. Key-only staff do not need to be OAuth test users. For these permissions, test grants can expire after seven days. Before relying on recurring reminders, review **Audience → Publish app** and applicable verification requirements. Publishing and verification are separate.
4. **Link Apps Script.** Return to the saved script. Choose **Project Settings → Google Cloud Platform (GCP) Project → Change project**. Paste the project number and click **Set project**. Confirm the displayed number matches. If blocked, ask the project administrator for Project Browser and OAuth Config Editor or equivalent permissions. An existing installation switching projects will require reauthorization and cannot switch back to its default project.
5. **Review permissions.** Open **Apps Script → Overview → Project OAuth Scopes**. Compare those scopes with **Google Auth Platform → Data Access → Add or remove scopes**. Include required scopes for your consent configuration, entering missing built-in scopes manually when necessary. Expect spreadsheet and Drive access, owner identity, external requests and trigger management. Review the actual list after each update. Do not paste credentials into GitHub.
6. **Handle warnings correctly.** If Google reports an unverified app, check the project, developer, audience and scopes. For external OAuth use that requires verification, follow [Google’s verification process](https://developers.google.com/apps-script/guides/client-verification) with the required verified domain, app information and privacy policy. Consult the Workspace administrator for policy blocks. A Cloud project is not a verification certificate.

### 3. Authorize and test privately

1. Reload the spreadsheet. Use **Office Dashboard → Set up new office**. Review the requested access as the owner, approve the permissions you intend to grant and rerun setup if prompted. Enter your office name. Setup moves the sheet into a new folder and creates the tabs and separate Dispatch, Approved knowledge and Fonts folders. Never share the parent folder.
2. Choose **Office Dashboard → Generate host key**. Use your own unique name and store the key privately. The owner can recover access through this spreadsheet menu.
3. In Apps Script select **Deploy → New deployment → Web app**. Set **Execute as → Me** and **Who has access → Only myself**. Deploy, finish any owner authorization and open the URL ending in **/exec**. Activate with your host key.
4. Use **Host Controls → Manage connections**. If using separate records storage, configure it before inviting staff or creating records. Set the letterhead in Orders → My Office. Add employees and file subjects, then test a draft, print preview and empty dispatch listing with synthetic data.

### 4. Choose staff access and verify it

Keep the owner deployment private. Create a second **Web app** deployment for employees. Choose **Execute as → Me** so operations run under the deploying account. Select the narrowest audience your office approves.

| Intended experience | Who has access | What staff see |
| --- | --- | --- |
| Dashboard key only | **Anyone**, the option allowing visitors without a Google account (manifest value `ANYONE_ANONYMOUS`) | Dashboard activation page |
| Restrict to Workspace | Your organization | Organization sign-in, then dashboard activation |
| Require a Google account | Anyone with a Google account | Google sign-in, then dashboard activation |

The first option makes the activation page internet-accessible and consumes owner quotas. Keep the workbook and script private. If anonymous access is unavailable or prohibited, use an approved sign-in option. GitHub Pages cannot override Google’s access policy.

1. Generate a test employee key in Host Controls. Open the **staff /exec** URL in a fresh private browser window signed out of Google. Never share the **/dev** editor test URL.
2. For key-only access, confirm the key form appears before any records. Reject a deliberately invalid key, then activate with the test employee key and verify Host Controls is absent. Remove the test session and key afterward.
3. If Google asks employees to sign in, check the staff deployment URL and audience. If Google asks employees to grant Drive or Sheets access, check **Execute as → Me**. If using Pages, configure the launcher with the same tested staff URL. Opening a linked Drive file separately can still require Google permission.

For updates, back up the workbook and private settings. Replace the three assembled files in the same project. Save and update each deployment to a new version. Test independently first. Keep the existing Cloud project, Script Properties and office setup.

**Google references** · [Cloud project linking](https://developers.google.com/apps-script/guides/cloud-platform-projects) · [OAuth consent](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Testing and production](https://support.google.com/cloud/answer/15549945) · [Web app permissions](https://developers.google.com/apps-script/guides/web) · [Access levels](https://developers.google.com/apps-script/manifest/web-app-api-executable)

## Connections

| Module | Host action |
| --- | --- |
| Google Sheets | The bound sheet controls identities. By default it also stores records. Optionally paste a second blank private spreadsheet URL or ID once, owned by the same account. This initializes Office, Orders and Recipients there. It does not import existing rows or move historical data. |
| Dispatch | Select a root Drive folder and first year. Use one subfolder per year. The first upload creates missing storage. Existing Google Sheets must be named **Dispatch Entry - YYYY** with Dispatch Number, Name & Address, Purpose, Remark, File in A–E on the first tab. Give users appropriate Drive access to open signed files separately. |
| VC | Select a Google Sheet with a **RajVC Auto** tab. Row 1 is a header. A–O contain ID, reference, date, topic, level, start, end, department, host, chair, role, room, locations, participants, status. Use YYYY-MM-DD or DD/MM/YYYY. Optional **VC History** A–G contains ID, date, revision, status, eligibility reason, seen, row JSON. Optional **Telegram Messages** D–H contains kind, ID, date, revision, text. Blank room filter includes all. The feed is read-only. The upstream scheduler is separate. |
| OfficeGPT | Supply a Gemini API key and an available Gemini model ID from your provider. Restrict the key to that API. Only use a dedicated folder of approved public documents. Never select the office root or a parent of confidential records. Prompt history is saved. Relevant files, questions and attachments can go to Google. Web queries may reach Wikipedia, Google News and government sites. Review your provider terms and costs first. |
| Telegram | In Manage Telegram enter a dedicated BotFather token. Map employee and creator identities, have recipients start the bot using their own links and sync. The workbook owner can enable or disable weekday reminders via Office Dashboard → Configure daily reminders. The five-minute trigger checks from 11:30 AM IST with a one-hour retry window. Delivery depends on quotas and Telegram. |
| Fonts | Provide licensed TTFs in the chosen folder. Use the family name as filename, for example Kruti Dev 010.ttf or DevLys 010.ttf. One file per family, up to 2.5 MB. These files are served to activated browsers. Check redistribution rights before enabling. |
| Calendar and map | Rajasthan 2026–27 holiday dates and weekends are included. For scans, supply your own folder with YYYY-MM.webp files under 3 MB. Set a trusted embeddable HTTPS atlas URL to enable the dashboard map. The private map dataset and original calendar images are excluded. |
| Office defaults | Set block, district and attendance recipient. Edit the rest in My Office. Use File and Pratilipi Suchi for dispatch prefixes. Only register uploads consume numbers. |
| eMitra | Upload the office’s own Excel report. Select displayed columns via Host Controls. Hiding a field does not restrict employee access to it. |

Google Sheets, Drive, external requests, owner identity and optional trigger management use Apps Script authorization. The owner supplies all permissions. API quotas, provider fees, regional attendance formats and IST scheduling apply. No external service key is required for ordinary drafting.

## Optional GitHub Pages

Use the Apps Script link directly unless you need another front end. Each office should use a dedicated trusted GitHub Pages origin. Other scripts running on that origin can access the same browser storage.

1. Enter your origin in Host Controls → Manage connections → Publishing. Use https://your-account.github.io without a trailing slash or repository path.
2. In Install.html expand the optional launcher section. Enter the tested staff /exec URL. Save index.html and site.js in a **separate** publishing repository. Publish those two files via Pages. The URL becomes public. Never include personal keys, workbook IDs, tokens or credentials in those files.
3. Check a fresh browser and a returning session. To disable embedding, clear the origin and remove the published launcher. This does not revoke sessions. Revoke those separately in Host Controls.

### Hindi voice typing

Open Tools → Unicode ⇄ Kruti Dev through your HTTPS Pages launcher. In the Unicode pane, choose **हिन्दी बोलें**, allow microphone access, and wait for **सुन रहा है** before speaking. Choose **रोकें** to finish and review the text. Each session ends after five minutes or when you leave the tool. Both sides still accept typed text without using the microphone.

Update both launcher files and redeploy the Apps Script project together. Direct Apps Script links do not enable the microphone. A recent browser with WebAssembly, AudioWorklet and gzip DecompressionStream support is required. The first use downloads about 35 MB from raw.githubusercontent.com. The browser caches the [TinyASR](https://github.com/dkaraush/tinyasr) runtime, Hindi model and speech detector when storage permits. Recognition uses only `hi-Deva`. Audio stays on the device. No speech API key is needed.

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
