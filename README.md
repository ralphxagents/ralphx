# RalphX

**Permission journals for read-only agents on X Layer**

[Website](https://ralphxagents.com/) · [Agent Desk](https://ralphxagents.com/app/) · [Browser verifier](https://ralphxagents.com/#verify) · [Gateway](https://github.com/ralphxagents/gateway) · [Contracts](https://github.com/ralphxagents/contracts)

**$RALPHX · X Layer · Chain ID 196**

```text
0x9d611d1ef54482c51c541995ae5a3cf4987dee22
```

This repository contains the journal verifier shared by the local RalphX dashboard and gateway. It reconstructs the permission history of a Block Reader session from a JSON export. You can inspect the last signed event, compare two versions of a journal or repeat the signature checks through a read-only X Layer RPC call.

**Status** · Alpha · Node.js 24 · X Layer mainnet, chain ID 196

## Contents

- [Verify an exported journal](#verify-an-exported-journal)
- [Run the alpha](#run-the-alpha)
- [Understand a verification result](#understand-a-verification-result)
- [Journal format](#journal-format)
- [Use the verifier from JavaScript](#use-the-verifier-from-javascript)
- [Test the behavior](#test-the-behavior)
- [Project structure](#project-structure)

## Verify an exported journal

The fastest way to get a record is to open [Block Reader](https://ralphxagents.com/#work), register an agent, grant it access and export the history. Save the file before closing or refreshing the tab.

### Local check

Install Node.js 24, npm and Git. Only this repository is needed for local verification.

```sh
git clone https://github.com/ralphxagents/ralphx.git
cd ralphx
npm ci
node check.mjs /path/to/record.json
```

Replace the final argument with the path to your export. After dependencies are installed, the default check runs offline. A successful run prints `Local verification passed`, followed by the public key, journal head, status and expiry.

### Optional X Layer check

With curl installed and an internet connection, run the same command with `--rpc`.

```sh
node check.mjs /path/to/record.json --rpc
```

The CLI first verifies locally, checks the network ID and selects one block height for the entire run. It then submits each public key, digest and signature to the RPC endpoint using `eth_call`. The RPC operator can see these inputs. The command does not broadcast a transaction or publish the journal.

If the RPC step fails after local verification succeeds, check connectivity and the endpoint response separately. Local verification and RPC availability are independent.

## Run the alpha

For the full local demo, start in a **new workspace directory**. Clone the repositories side by side so the relative imports resolve. The commands below use a POSIX shell.

```sh
mkdir ralphx-workspace
cd ralphx-workspace
for repo in ralphx app gateway contracts; do
  git clone "https://github.com/ralphxagents/$repo.git"
  (cd "$repo" && npm ci)
done

(cd app && npm run build)
(cd gateway && npm test)
(cd gateway && npm start)
```

Open [the local dashboard](http://127.0.0.1:4173) in one tab. The local server keeps one session in memory. Restart it for a fresh session after a reload.

| Goal | Next step |
| --- | --- |
| Sign and export a history offline | Open the generated `app/RalphX.html` directly. It includes a fixed block snapshot. |
| Request live analysis | Configure the [gateway](https://github.com/ralphxagents/gateway) privately before starting it. Model requests may incur charges. |
| Develop the public site | Use the independent [web project](https://github.com/ralphxagents/app/tree/main/web) inside the app repository. |
| Simulate contract permissions | Follow the [contract instructions](https://github.com/ralphxagents/contracts). This optional experiment requires a compatible RPC endpoint. |

## Understand a verification result

Suppose you register at 12:00, grant ten minutes of access at 12:01 and revoke it at 12:03. You export once before revocation and once after.

| Export | Last signed state | What you can conclude |
| --- | --- | --- |
| 12:02 | `GRANTED` | The file contains a grant scheduled to expire at 12:11. |
| 12:04 | `REVOKED` | The later file includes a revocation and the reconstructed expiry is zero. |

Both files can pass verification. The earlier file cannot tell you about an event that happened after export. Likewise, a grant whose time has elapsed can still appear as `GRANTED` in the journal. Always interpret the expiry alongside the status.

For comparisons, retain a trusted public key and the latest accepted head outside the file. A self-contained export alone cannot establish who controlled the key, whether the history is current or whether an agent actually performed a task.

## Journal format

An export contains a lowercase hexadecimal public key in `key` and an ordered list of 1–24 entries in `entries`. Each entry contains an event array and a hexadecimal signature in `sig`.

| Event | Signed array | Rule |
| --- | --- | --- |
| Registration | `["register", time, name]` | First entry only. Names contain 1–32 permitted characters. |
| Grant | `["grant", time, skillHash, seconds]` | The skill hash must match the block brief. Supported durations are 60, 600 and 3600 seconds. |
| Revocation | `["revoke", time]` | Follows a granted state and clears its expiry. |

Event times are milliseconds since the Unix epoch and must be nondecreasing. The block brief identifies the skill version and the fields used for a summary: height, transaction count, gas used, gas limit and block hash.

### How entries are linked

1. The verifier encodes the domain, chain ID, public key, entry index, previous head and event as an ordered JSON array.
2. It hashes the UTF-8 representation with SHA-256 and checks the SLH-DSA-SHA2-128s signature against that digest.
3. It validates the event and updates the permission state.
4. It derives the next head from the digest and signature. A subsequent entry must refer to this head.

The initial head is the empty string. The compatibility domain remains `PermitLab/local/0.1`. The verifier expects a 32-byte public key and a 7,856-byte signature. See [journal.mjs](./journal.mjs) for the exact encoding.

## Use the verifier from JavaScript

Save this example as `inspect.mjs` beside `journal.mjs` and run `node inspect.mjs /path/to/record.json`.

```js
import { readFile } from 'node:fs/promises'
import { verify } from './journal.mjs'

const file = await readFile(process.argv[2], 'utf8')
const { name, status, expiry, head } = await verify(JSON.parse(file))

console.log({
  name,
  status,
  expiresAt: expiry ? new Date(expiry).toISOString() : null,
  head
})
```

Invalid input causes verification to throw. An integration should stop processing the record if verification fails.

## Test the behavior

Use a disposable browser session and keep the original export unchanged.

1. Export immediately after granting access.
2. Revoke access and export a second file. Compare the two heads and statuses.
3. In a separate copy, edit the registered name while keeping its signature unchanged. The verifier should reject the edited copy.
4. Run `npm test` in the sibling gateway directory for integration checks covering authorization, rollback, revoked access and monitoring.

## Project structure

| File | Responsibility |
| --- | --- |
| [journal.mjs](./journal.mjs) | Event validation, signature verification and state reconstruction |
| [check.mjs](./check.mjs) | Command-line entry point and optional RPC checks |
| [rpc.mjs](./rpc.mjs) | JSON-RPC transport using curl |
| [package.json](./package.json) | Runtime dependency and check script |

The [Solidity experiment](https://github.com/ralphxagents/contracts) uses its own signing domain. It does not enforce access to the running gateway. The browser journal covers Block Reader permissions only. Wallet Watch maintains its own server-side observations.
