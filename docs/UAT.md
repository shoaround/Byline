# User Acceptance Testing (UAT): Byline

## 1. Gno Smart Contract Unit Tests (`gno test`): 10/10 PASS
- [x] `TestFormatGNOT`
- [x] `TestEscapeXML`
- [x] `TestRenderEditionCardDeterministic`
- [x] `TestRenderProfileBadge`
- [x] `TestRegisterAndUpdateProfile`
- [x] `TestRejectUnsafeLinkURL`
- [x] `TestRejectDuplicateHandleAndInvalidHandle`
- [x] `TestPublishAndFreeCollect`
- [x] `TestPaidCollectWithCoAuthorReferrerAndRefund`
- [x] `TestTipCreatorAndRender`

## 2. Live `onyx-1` Testnet End-to-End Verification: ALL PASS
- [x] Deploy `p/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/svgcard` (Block `1644980`)
- [x] Deploy `r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/hub` (Block `1644981`)
- [x] Live `RegisterProfile("clara")` (Block `1645003`)
- [x] Live `PublishPost` #1 (`1.5 GNOT`, cap 50, Block `1645004`) & #2 (Free, Open, Block `1645005`)
- [x] Live Paid `CollectPost(1)` (`1.5 GNOT` zero-custody atomic payout, Block `1654757`)
- [x] Live Direct `TipCreator("clara")` (`0.5 GNOT` + supporter wall note, Block `1654758`)
- [x] Live `GetStatsJSON()` verified: `{"creators":1,"posts":2,"editions":1,"tips":1,"totalVolumeUgnot":2000000}`
- [x] Live `GetEditionSVG(1)` verified: valid deterministic SVG returned from `onyx-1`
- [x] Live `gnoweb` HTTP 200 verified at `https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/hub`

## 3. Frontend Build & Browser QA
- [x] `npm.cmd run build` (`tsc -b && vite build`) passes with 0 errors
- [x] Light Mode (Warm Newsprint) + Dark Mode (Archival Dark) toggle verified
- [x] Real History API URL routing (`/`, `/explore`, `/studio`, `/@clara`, `/p/1`) + refresh survival verified
- [x] Adena Wallet login gate enforced for full article reading, Studio publishing, Collect, and Tip
- [ ] Manual browser check with user's Adena Wallet extension on `http://localhost:5174/`
