# Agent Instructions

## Free-tier-friendly development workflow

MyStreamTV is developed with a deliberately cost-conscious workflow. Preserve this approach when planning, implementing, testing, and deploying changes.

### Hosting and deployment

- **Vercel is for production.** Keep production deployments tied to the intended production branch/workflow; do not use Vercel Preview deployments as the default development feedback loop.
- **Avoid unnecessary Vercel builds and previews.** Be mindful of build/deployment quotas and ignored-build-step behavior. A skipped or ignored deployment is not a successful build or test.
- **Netlify is preview-only when an already-configured preview is available and usable.** Do not assume it is available, trigger extra deployments just for convenience, or recommend a paid upgrade to restore previews.
- Never change hosting plans, enable paid features, or incur costs without the user's explicit approval.

### Verification

- Use **GitHub Actions as the primary verification path**: run the repository's typecheck, automated tests, and production build checks.
- Prefer local checks and CI over deploying a preview just to verify a code change.
- If a preview environment is unavailable, report that clearly and rely on the available checks plus practical local/device testing. Do not describe a skipped deployment as a passing verification.
- Fix failing checks before asking the user to merge. Do not claim checks passed until their actual results are available.

### Branch and pull-request discipline

- Make changes on a focused feature or documentation branch and open a pull request against `main`.
- Keep related work together in a sensible PR; avoid unnecessary tiny PRs and deployment churn, without making reviews unwieldy.
- Summarize behavior changes, important implementation choices, and verification results in the PR description.
- Review the diff and relevant edge cases. Request or perform a thorough review for each meaningful phase, not for every small commit.
- **Never merge a pull request on the user's behalf.** The user reviews and decides when to merge.

### Guiding rule

Optimize for reliable progress within the free tier: **GitHub Actions for confidence, Netlify preview only when already available, and Vercel for production.** Do not spend money or consume deployment quota when a cheaper, reliable verification path exists.
