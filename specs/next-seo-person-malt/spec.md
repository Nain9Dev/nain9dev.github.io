# Person Malt profile

Status: In progress

## Objective

The owner's Malt freelancer profile carries his name, his role as a backend developer in Python and .NET, and a link to the `Nain9Dev` GitHub account. Listing it in the `Person` `sameAs` lets search engines tie that profile to the same entity as the site and the GitHub, GitLab, LinkedIn and dev.to profiles.

## Requirements

- SEO-026: When any page is rendered, the `Person` `sameAs` shall also list `https://www.malt.com/profile/aitornainmendozavallejo`, once.
- SEO-027: When any page is rendered, the `Organization` `sameAs` shall not list it (the profile is personal, as in SEO-019 and SEO-025).

## Edge cases

- Malt serves the same profile under country domains (`malt.es`, `malt.fr`); only the canonical `www.malt.com` URL is listed.

## Out of scope

- Any change to the Malt profile itself.
- Visible links to Malt in the page body or footer.

## Session state

- Last updated: 2026-12-08
- Done: spec, tests SEO-026 and SEO-027 (written first), implementation, requirements, traceability.
- Next: owner review and merge; production check of the JSON-LD (ES and EN).
- Blocked: —
