# Data policy

Starts when this policy is merged. Contact: the project maintainer (@ProjectFuritsu).

## How we keep data accurate
- We copy names, times, dates and amounts as the source shows them. We don't guess.
- Not everything is word for word. We may:
  - put facts into our fields, lists and categories;
  - use one spelling for category names, such as cancer types;
  - write short news summaries in our own words;
  - show several source prices as a range, labeled "Estimated" with the date;
  - translate text, and say that it is translated.
- These changes must not change the meaning. Changes to the data are recorded in Git and the changelog.
- Facts need a source. `null` or an empty value means "Not given", not "none" or "free".
- A person compares new or changed facts with their source. Automatic checks test the file format, not whether a fact is true.

## How long we keep data
- **v2 records:** we keep them while they are useful and we can verify them. We check them at least every 6 months; the first check is due within 6 months of this policy starting. If a check fails and we still can't confirm the record after 30 days, we remove it from v2. If only one value can't be confirmed, we remove or correct that value.
- **v1 records:** v1 is frozen and is not rechecked, so it may be out of date. It stays until its stop date. Privacy removals also apply to v1. If we remove a person's record from v2, we also remove it from v1.
- **Doctor photos:** used only with written consent, while the consent and record are valid. Consent forms are private and never stored in this repository. We keep them only as long as needed or as the law requires.
- **Reports from users** (`POST /v2/reports`): a daily job deletes a closed report 90 days after it was closed, and a report nobody closed 1 year after it was sent. Deleted reports can stay in Cloudflare's database backups for up to 30 more days.
- **Logs:** Cloudflare may process technical request data. How long logs are kept depends on our Cloudflare settings.
- **Deploy emails:** kept only as long as needed to run the project.
- **New types of data:** we set their retention rules before release.

## Reports from users
- We store the record that was reported, the text, the status and the dates. We don't ask for a name or contact details, and we don't save the IP address in the database. Cloudflare uses the IP address to limit spam.
- Reports are private. Only people the maintainer allows can read them, after a login.
- Reports must not include patient names, contact details or health information. If one does, we delete it as soon as we see it.
- A report never changes the data by itself. We check a source first.

## Privacy and removal requests
- Use the [privacy request form](https://github.com/ProjectFuritsu/CancerOpenData/issues/new/choose). It is public, so don't include private details.
- To report private data that should not be public, use the private form in [SECURITY.md](SECURITY.md).
- After we confirm that data must be removed, we remove it from the live API (v1 and v2) in the next deploy. We must not bring it back in a rollback.
- Privacy requests stay public on GitHub, even after they are closed. If one contains private details, we delete the issue.

## What we can't remove
- Removed data can stay in this repository's public Git history. For serious privacy problems, we will consider removing it from the history too.
- We can't delete copies saved by other apps or people. Our license does not remove anyone's privacy rights.

## Check log
Add a row after each check. Don't include personal data.

| Date | Dataset and records checked | Result | Checked by (GitHub username) |
|---|---|---|---|
