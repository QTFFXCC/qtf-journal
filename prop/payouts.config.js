// On-chain payout sources. Rise company accounts (RiseUSD ledger on Arbitrum One): every executed payment from a
// firm's company account is recorded on-chain before the trader withdraws (to a bank, a card or crypto).
// Addresses are public; list compiled from damnpropfirms.com's methodology, checked against Arbitrum.
// Only Rise payouts are counted, so a firm that also pays by bank, crypto or other rails shows less than it pays.
export const RISE_USD = '0xace876e867ecf2c3d1b8097b160a666adce04cd0'
export const RISE_SINCE = '2026-06-20'
export const RISE = [
  { firm: 'tradeify', acct: '0x6f7a634a9d5f47a9da491a095f1c8375dc9495c1' },
  { firm: 'mff', acct: '0x228d19d3f95727625018272bb534ff3b17d2e212' },
  { firm: 'fundednext', acct: '0x3a19638e995791676f8b4c5bc4e6f7a74d87f10e' },
  { firm: 'bg', acct: '0x2a289ea079ad8b798186ca0cef17747f1ccc5844' },
  { firm: 'e8', acct: '0x11879c38d7889f98d07957a46ad4f2e398835915' },
  { firm: 'fff', acct: '0xa9730dc351507b730c629e11ce2e2a1afec8f5b4' },
  { firm: 'topone', acct: '0x498578d100d13826836e078d5b6a7094cc54eb32' },
  { firm: 'phidias', acct: '0xd615b4fa6c05295f95f191c0da83aa296c98ff1a' },
  { firm: 'alphafut', acct: '0x99e4e17afac460736a2df1c1bd27e70e9c7b14e1' },
  { firm: 'tradeday', acct: '0x7f452224633654653f37e5e5ce2f0f01d3623c91' },
  { firm: 'blusky', acct: '0x736cb34fdf4515f13493b4553b7aa7bb2e79ec9b' },
  { firm: 'the5ers', acct: '0x561bd6e920f28e0d691bd6ecce175dd409ab8833' },
  { firm: 'mfp', acct: '0x748184d5661eaeb7432e9c7612ebece1f8f93d3a' },
]
