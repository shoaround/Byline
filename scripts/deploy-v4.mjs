import fs from "node:fs";
import path from "node:path";
import { GnoJSONRPCProvider, GnoWallet } from "../web/node_modules/@gnolang/gno-js-client/dist/index.mjs";
import { TransactionEndpoint } from "../web/node_modules/@gnolang/tm2-js-client/dist/index.mjs";

const args = process.argv.slice(2);
const netIdx = args.indexOf("--network");
const network = netIdx >= 0 && args[netIdx + 1] ? args[netIdx + 1] : "onyx-1";

const NETWORKS = {
  "onyx-1": { rpcUrl: "https://gnoland-testnet-rpc.itrocket.net", gnowebUrl: "https://onyx.testnets.gno.land" },
  "gnoland-1": { rpcUrl: "https://rpc.gno.land:443", gnowebUrl: "https://gno.land" },
};

const cfg = NETWORKS[network];
if (!cfg) {
  console.error(`Unsupported network "${network}". Use "onyx-1" or "gnoland-1".`);
  process.exit(1);
}

const NAMESPACE = "g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38";
const BASE = path.resolve(import.meta.dirname, "../gno");

function loadMemFiles(dir) {
  return fs
    .readdirSync(dir)
    .filter((n) => (n.endsWith(".gno") || n === "gnomod.toml") && !n.endsWith("_test.gno"))
    .sort()
    .map((name) => ({ name, body: fs.readFileSync(path.join(dir, name), "utf8") }));
}

async function deployPkg(wallet, name, pkgPath, dir) {
  const files = loadMemFiles(dir);
  const res = await wallet.deployPackage(
    { name, path: pkgPath, files },
    TransactionEndpoint.BROADCAST_TX_COMMIT,
    undefined,
    new Map([["ugnot", 50_000_000]]),
    { gas_wanted: 200_000_000n, gas_fee: "10000000ugnot" }
  );
  const err = res?.check_tx?.ResponseBase?.Error || res?.deliver_tx?.ResponseBase?.Error;
  if (err) throw new Error(`Deploy ${pkgPath} failed: ${JSON.stringify(err)}`);
  console.log(`  DEPLOY OK ${pkgPath} | height=${res?.height} | gas=${res?.deliver_tx?.GasUsed} | hash=${res?.hash}`);
}

async function main() {
  const privHex = (process.env.BYLINE_PRIVKEY || "").trim().replace(/^0x/i, "");
  const mnemonic = (process.env.BYLINE_MNEMONIC || "").trim();
  const provider = await GnoJSONRPCProvider.create(cfg.rpcUrl);
  let wallet;
  if (/^[0-9a-fA-F]{64}$/.test(privHex)) {
    wallet = await GnoWallet.fromPrivateKey(Uint8Array.from(Buffer.from(privHex, "hex")), { addressPrefix: "g" });
  } else if (mnemonic) {
    wallet = await GnoWallet.fromMnemonic(mnemonic, { addressPrefix: "g" });
  } else {
    throw new Error("Set BYLINE_PRIVKEY (64-char hex) or BYLINE_MNEMONIC for g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38.");
  }
  wallet.connect(provider);
  const addr = await wallet.getAddress();
  if (addr !== NAMESPACE) {
    throw new Error(`Wallet mismatch: expected ${NAMESPACE}, got ${addr}. Never mix wallets.`);
  }

  console.log(`=== DEPLOYING BYLINE V4 TO ${network} (${cfg.rpcUrl}) as ${addr} ===`);
  await deployPkg(wallet, "avl", `gno.land/p/${NAMESPACE}/byline/v4/avl`, `${BASE}/p/byline/v4/avl`);
  await deployPkg(wallet, "splits", `gno.land/p/${NAMESPACE}/byline/v4/splits`, `${BASE}/p/byline/v4/splits`);
  await deployPkg(wallet, "mdproof", `gno.land/p/${NAMESPACE}/byline/v4/mdproof`, `${BASE}/p/byline/v4/mdproof`);
  await deployPkg(wallet, "svgcard", `gno.land/p/${NAMESPACE}/byline/v4/svgcard`, `${BASE}/p/byline/v4/svgcard`);
  await deployPkg(wallet, "hub", `gno.land/r/${NAMESPACE}/byline/v4/hub`, `${BASE}/r/byline/v4/hub`);
  await deployPkg(wallet, "perks", `gno.land/r/${NAMESPACE}/byline/v4/perks`, `${BASE}/r/byline/v4/perks`);
  await deployPkg(wallet, "press", `gno.land/r/${NAMESPACE}/byline/v4/press`, `${BASE}/r/byline/v4/press`);
  await deployPkg(wallet, "market", `gno.land/r/${NAMESPACE}/byline/v4/market`, `${BASE}/r/byline/v4/market`);
  await deployPkg(wallet, "bounties", `gno.land/r/${NAMESPACE}/byline/v4/bounties`, `${BASE}/r/byline/v4/bounties`);
  console.log(`Done! Inspect at ${cfg.gnowebUrl}/r/${NAMESPACE}/byline/v4/hub`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
