# RalphX

A local prototype for granting an agent temporary access to one task on X Layer. The agent reads public block statistics and requests a short summary via the RalphX gateway. It has no wallet or transaction permissions.

## Run the alpha

Use Node.js 24, npm, Git and curl. Clone the repositories side by side in an empty directory. The app and gateway import the journal directly from this repository.

```sh
for repo in ralphx app gateway contracts; do
  git clone https://github.com/ralphxagents/$repo.git
  (cd "$repo" && npm ci)
done
(cd app && npm run build)
cd gateway
npm test
npm start
```

Open http://127.0.0.1:4173 in one tab. For live reports, configure the [gateway](https://github.com/ralphxagents/gateway) before starting. For offline signing, open the built app file directly.

## Verify an exported journal

From the ralphx directory, run `node check.mjs /path/to/permit.json`. Append `--rpc` to also check each signature through a read-only call on X Layer (chain 196).

The journal links registration, grants and revocations using SLH-DSA-SHA2-128s signatures. It retains the original `PermitLab/local/0.1` domain for compatibility with alpha exports. Verification checks the supplied history. An old export cannot establish the latest permission state or prove that a model ran.

[Dashboard](https://github.com/ralphxagents/app) · [Gateway](https://github.com/ralphxagents/gateway) · [Solidity experiment](https://github.com/ralphxagents/contracts)

The Solidity experiment uses a separate message format and does not enforce gateway access. This alpha is for local evaluation only.
