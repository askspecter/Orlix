// Vercel Serverless Function — /api/chat
// Routes to providers:
//   mimo-*   → api.xiaomimimo.com   (MIMO_API_KEY)
//   venice-* → api.venice.ai        (VENICE_API_KEY) — OpenAI-compatible, uncensored, no data retention
//   claude-* → llm.bankr.bot/v1/messages  (BANKR_LLM_KEY) — Anthropic format
//   all else → llm.bankr.bot/v1/chat/completions (BANKR_LLM_KEY) — OpenAI-compatible

const { checkLimits, allowedOrigin } = require('./_guard');

// ── Allowed models whitelist — reject anything not listed ────────────────────
const ALLOWED_MODELS = new Set([
  // Anthropic (via Bankr)
  'claude-sonnet-5', 'claude-haiku-4-5-20251001', 'claude-opus-4-8',
  // Mimo
  'mimo-v2.5-pro-ultraspeed',
  // Venice
  'venice/venice-uncensored-1-2', 'venice/e2ee-venice-uncensored-24b-p',
  // OpenAI (via Bankr)
  'gpt-5.4', 'gpt-5-nano', 'gpt-5.2-codex',
  // Google (via Bankr)
  'gemini-3.1-pro', 'gemini-3-flash',
  // xAI (via Bankr)
  'grok-4.20', 'grok-4.1-fast',
  // DeepSeek (via Bankr)
  'deepseek-v3.2',
  // Moonshot (via Bankr)
  'kimi-k3', 'kimi-k2.7-code',
  // Alibaba (via Bankr)
  'qwen3-coder', 'qwen3.7-plus', 'qwen3.6-flash',
]);

// ── Tool definitions (X Layer onchain read tools) ───────────────────────────────
const ALL_TOOLS = [
  {
    name: 'base_get_eth_balance',
    description: 'Get the native OKB balance of a wallet address on X Layer',
    input_schema: {
      type: 'object',
      properties: {
        address: { type: 'string', description: 'Ethereum wallet address (0x...)' },
        chain:   { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      },
      required: ['address']
    }
  },
  {
    name: 'base_get_gas_price',
    description: 'Get the current gas price in gwei on X Layer',
    input_schema: {
      type: 'object',
      properties: {
        chain: { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      }
    }
  },
  {
    name: 'base_get_transaction',
    description: 'Get details of a transaction by its hash on X Layer',
    input_schema: {
      type: 'object',
      properties: {
        tx_hash: { type: 'string', description: 'Transaction hash (0x...)' },
        chain:   { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      },
      required: ['tx_hash']
    }
  },
  {
    name: 'base_get_latest_block',
    description: 'Get the latest block information (tx count, gas usage) on X Layer',
    input_schema: {
      type: 'object',
      properties: {
        chain: { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      }
    }
  },
  {
    name: 'base_get_token_balance',
    description: 'Get ERC20 token balance for a wallet address on X Layer',
    input_schema: {
      type: 'object',
      properties: {
        wallet_address: { type: 'string', description: 'Wallet address to check' },
        token_address:  { type: 'string', description: 'ERC20 token contract address on the selected chain' },
        chain:          { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      },
      required: ['wallet_address', 'token_address']
    }
  },
  {
    name: 'base_get_network_info',
    description: 'Get general network info (chain ID, latest block, gas price) for X Layer',
    input_schema: {
      type: 'object',
      properties: {
        chain: { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      }
    }
  },
  {
    name: 'web_search',
    description: 'Search the web for current information, news, prices, research papers, or any topic',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        count: { type: 'number', description: 'Number of results 1-10, default 5' }
      },
      required: ['query']
    }
  },
  {
    name: 'fetch_webpage',
    description: 'Fetch and read content from any public URL or webpage',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Full URL to fetch' }
      },
      required: ['url']
    }
  },
  {
    name: 'github_repo_info',
    description: 'Get details about a GitHub repository: stars, description, language, topics, issues',
    input_schema: {
      type: 'object',
      properties: {
        owner: { type: 'string', description: 'GitHub username or organization' },
        repo: { type: 'string', description: 'Repository name' }
      },
      required: ['owner', 'repo']
    }
  },
  {
    name: 'dexscreener_search',
    description: 'Search for tokens on DexScreener by name or symbol. Returns price, liquidity, volume, and market data on X Layer.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Token name, symbol, or contract address to search for (e.g. "ORLIX", "pepe", "0x...")' }
      },
      required: ['query']
    }
  },
  {
    name: 'dexscreener_token',
    description: 'Get full market data for a specific token on X Layer: price, liquidity, volume, price changes 1h/6h/24h, buy/sell txns, market cap, FDV',
    input_schema: {
      type: 'object',
      properties: {
        address: { type: 'string', description: 'Token contract address (0x...)' }
      },
      required: ['address']
    }
  },
  {
    name: 'base_erc20_info',
    description: 'Get ERC20 token details on X Layer: name, symbol, decimals, total supply. Optionally check a wallet\'s balance of that token.',
    input_schema: {
      type: 'object',
      properties: {
        token_address:  { type: 'string', description: 'ERC20 token contract address (0x...)' },
        wallet_address: { type: 'string', description: 'Optional: wallet address to check token balance for' },
        chain:          { type: 'string', enum: ['xlayer'], description: 'Which chain to query — X Layer (chain ID 196)' }
      },
      required: ['token_address']
    }
  },
];

// ── Base MCP tool executor ────────────────────────────────────────────────────
const XLAYER_RPC = 'https://rpc.xlayer.tech';

// DexScreener chains Orlix surfaces in analytics/search.
const SUPPORTED_CHAINS = new Set(['xlayer']);
const CHAIN_LABELS = { xlayer: 'X Layer' };

// Onchain read tools (balance/gas/tx/block) target X Layer.
const CHAINS = {
  xlayer: { id: 196,  name: 'X Layer', rpc: XLAYER_RPC, explorer: 'https://www.oklink.com/xlayer', bridge: null },
};
function chainOf(input) { return CHAINS[(input && input.chain) || 'xlayer'] || CHAINS.xlayer; }

async function rpc(method, params = [], url = XLAYER_RPC) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(8000),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.result;
}

async function executeTool(name, input) {
  try {
    switch (name) {
      case 'base_get_eth_balance': {
        const c = chainOf(input);
        const hex = await rpc('eth_getBalance', [input.address, 'latest'], c.rpc);
        const okb = (parseInt(hex, 16) / 1e18).toFixed(8);
        return { address: input.address, balance_okb: okb, network: c.name, chain_id: c.id };
      }
      case 'base_get_gas_price': {
        const c = chainOf(input);
        const hex = await rpc('eth_gasPrice', [], c.rpc);
        const gwei = (parseInt(hex, 16) / 1e9).toFixed(6);
        return { gas_price_gwei: gwei, network: c.name, chain_id: c.id };
      }
      case 'base_get_transaction': {
        const c = chainOf(input);
        const tx = await rpc('eth_getTransactionByHash', [input.tx_hash], c.rpc);
        if (!tx) return { error: 'Transaction not found', tx_hash: input.tx_hash, network: c.name };
        const receipt = await rpc('eth_getTransactionReceipt', [input.tx_hash], c.rpc).catch(() => null);
        return {
          hash:           tx.hash,
          from:           tx.from,
          to:             tx.to,
          value_eth:      (parseInt(tx.value, 16) / 1e18).toFixed(8),
          gas_price_gwei: (parseInt(tx.gasPrice, 16) / 1e9).toFixed(6),
          block_number:   tx.blockNumber ? parseInt(tx.blockNumber, 16) : null,
          status:         receipt ? (receipt.status === '0x1' ? 'success' : 'failed') : 'pending',
          network:        c.name,
          chain_id:       c.id
        };
      }
      case 'base_get_latest_block': {
        const c = chainOf(input);
        const b = await rpc('eth_getBlockByNumber', ['latest', false], c.rpc);
        return {
          block_number:      parseInt(b.number, 16),
          hash:              b.hash,
          timestamp:         new Date(parseInt(b.timestamp, 16) * 1000).toISOString(),
          transaction_count: b.transactions.length,
          gas_used:          parseInt(b.gasUsed, 16),
          gas_limit:         parseInt(b.gasLimit, 16),
          base_fee_gwei:     b.baseFeePerGas ? (parseInt(b.baseFeePerGas, 16) / 1e9).toFixed(6) : null,
          network:           c.name,
          chain_id:          c.id
        };
      }
      case 'base_get_token_balance': {
        const c = chainOf(input);
        const data = '0x70a08231' + input.wallet_address.replace('0x', '').padStart(64, '0');
        const hex  = await rpc('eth_call', [{ to: input.token_address, data }, 'latest'], c.rpc);
        const raw  = parseInt(hex, 16);
        return {
          wallet:      input.wallet_address,
          token:       input.token_address,
          balance_raw: raw.toString(),
          network:     c.name,
          chain_id:    c.id,
          note:        'Divide balance_raw by 10^decimals to get human-readable amount'
        };
      }
      case 'base_get_network_info': {
        const c = chainOf(input);
        const [blockHex, gasPriceHex, chainIdHex] = await Promise.all([
          rpc('eth_blockNumber', [], c.rpc),
          rpc('eth_gasPrice', [], c.rpc),
          rpc('eth_chainId', [], c.rpc),
        ]);
        return {
          chain_id:       parseInt(chainIdHex, 16),
          network:        c.name,
          latest_block:   parseInt(blockHex, 16),
          gas_price_gwei: (parseInt(gasPriceHex, 16) / 1e9).toFixed(6),
          rpc_endpoint:   c.rpc,
          explorer:       c.explorer,
          bridge:         c.bridge,
        };
      }
      case 'web_search': {
        const braveKey = process.env.BRAVE_API_KEY;
        const count = Math.min(input.count || 5, 10);
        if (braveKey) {
          const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(input.query)}&count=${count}`, {
            headers: { 'Accept': 'application/json', 'Accept-Encoding': 'gzip', 'X-Subscription-Token': braveKey }
          });
          const data = await r.json();
          const results = (data.web?.results || []).slice(0, count).map(r => ({
            title: r.title, url: r.url, description: r.description, published: r.age
          }));
          return { query: input.query, results, source: 'Brave Search' };
        }
        const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(input.query)}&format=json&no_html=1&skip_disambig=1`);
        const data = await r.json();
        const results = [];
        if (data.AbstractText) results.push({ title: data.Heading, description: data.AbstractText, url: data.AbstractURL });
        (data.RelatedTopics || []).slice(0, 4).forEach(t => {
          if (t.Text) results.push({ title: t.Text.split(' - ')[0], description: t.Text, url: t.FirstURL });
        });
        return { query: input.query, results, source: 'DuckDuckGo (add BRAVE_API_KEY for full web search)' };
      }
      case 'fetch_webpage': {
        const r = await fetch(input.url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OrlixAgent/1.0)' },
          redirect: 'follow'
        });
        if (!r.ok) return { error: `HTTP ${r.status}`, url: input.url };
        const html = await r.text();
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 8000);
        return { url: input.url, content: text, chars: text.length };
      }
      case 'github_repo_info': {
        const r = await fetch(`https://api.github.com/repos/${input.owner}/${input.repo}`, {
          headers: { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'OrlixAgent/1.0' }
        });
        if (!r.ok) return { error: `Repo not found: ${input.owner}/${input.repo}` };
        const d = await r.json();
        return {
          full_name: d.full_name, description: d.description,
          stars: d.stargazers_count, forks: d.forks_count,
          language: d.language, topics: d.topics,
          open_issues: d.open_issues_count, license: d.license?.name,
          created: d.created_at, updated: d.updated_at,
          url: d.html_url, homepage: d.homepage
        };
      }
      case 'dexscreener_search': {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(input.query)}`, {
          signal: AbortSignal.timeout(8000)
        });
        if (!r.ok) return { error: `DexScreener error: ${r.status}` };
        const data = await r.json();
        const pairs = (data.pairs || [])
          .filter(p => SUPPORTED_CHAINS.has(p.chainId))
          .slice(0, 8)
          .map(p => ({
            name:             p.baseToken?.name,
            symbol:           p.baseToken?.symbol,
            address:          p.baseToken?.address,
            price_usd:        p.priceUsd,
            liquidity_usd:    p.liquidity?.usd,
            volume_24h:       p.volume?.h24,
            price_change_24h: p.priceChange?.h24,
            market_cap:       p.marketCap,
            pair_url:         p.url,
            chain:            CHAIN_LABELS[p.chainId] || 'X Layer',
          }));
        return { query: input.query, results: pairs, chains: ['X Layer'], source: 'DexScreener' };
      }
      case 'dexscreener_token': {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${input.address}`, {
          signal: AbortSignal.timeout(8000)
        });
        if (!r.ok) return { error: `DexScreener error: ${r.status}` };
        const data = await r.json();
        const supported = (data.pairs || []).filter(p => SUPPORTED_CHAINS.has(p.chainId));
        if (!supported.length) return { error: 'Token not found on X Layer', address: input.address };
        const best = supported.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        const age  = best.pairCreatedAt ? Math.floor((Date.now() - best.pairCreatedAt) / 86400000) + ' days' : null;
        const buys = best.txns?.h24?.buys || 0;
        const sells = best.txns?.h24?.sells || 0;
        return {
          name:             best.baseToken?.name,
          symbol:           best.baseToken?.symbol,
          address:          input.address,
          price_usd:        best.priceUsd,
          price_change_1h:  best.priceChange?.h1,
          price_change_6h:  best.priceChange?.h6,
          price_change_24h: best.priceChange?.h24,
          liquidity_usd:    best.liquidity?.usd,
          volume_1h:        best.volume?.h1,
          volume_6h:        best.volume?.h6,
          volume_24h:       best.volume?.h24,
          buys_24h:         buys,
          sells_24h:        sells,
          buy_sell_ratio:   sells > 0 ? (buys / sells).toFixed(2) : buys > 0 ? 'inf' : '0',
          market_cap:       best.marketCap,
          fdv:              best.fdv,
          dex:              best.dexId,
          pair_age:         age,
          pair_url:         best.url,
          chain:            CHAIN_LABELS[best.chainId] || 'X Layer'
        };
      }
      case 'base_erc20_info': {
        const c = chainOf(input);
        function decodeStrLocal(hex) {
          try {
            if (!hex || hex === '0x') return '';
            const raw = hex.slice(2);
            if (raw.length < 128) return '';
            const len = parseInt(raw.slice(64, 128), 16);
            return Buffer.from(raw.slice(128, 128 + len * 2), 'hex').toString('utf8').replace(/\0/g, '');
          } catch { return ''; }
        }
        const [nameHex, symHex, decHex, supHex] = await Promise.allSettled([
          rpc('eth_call', [{ to: input.token_address, data: '0x06fdde03' }, 'latest'], c.rpc),
          rpc('eth_call', [{ to: input.token_address, data: '0x95d89b41' }, 'latest'], c.rpc),
          rpc('eth_call', [{ to: input.token_address, data: '0x313ce567' }, 'latest'], c.rpc),
          rpc('eth_call', [{ to: input.token_address, data: '0x18160ddd' }, 'latest'], c.rpc),
        ]);
        const decimals  = decHex.status === 'fulfilled' ? (parseInt(decHex.value, 16) || 18) : 18;
        const supplyRaw = supHex.status === 'fulfilled' && supHex.value && supHex.value !== '0x' ? BigInt(supHex.value) : 0n;
        const result = {
          address:      input.token_address,
          name:         nameHex.status === 'fulfilled' ? decodeStrLocal(nameHex.value) : 'Unknown',
          symbol:       symHex.status  === 'fulfilled' ? decodeStrLocal(symHex.value)  : '?',
          decimals,
          total_supply: supplyRaw > 0n ? (Number(supplyRaw) / Math.pow(10, decimals)).toLocaleString() : 'Unknown',
          chain:        c.name,
          chain_id:     c.id
        };
        if (input.wallet_address) {
          const balData = '0x70a08231' + input.wallet_address.replace('0x', '').padStart(64, '0');
          const balHex  = await rpc('eth_call', [{ to: input.token_address, data: balData }, 'latest'], c.rpc).catch(() => null);
          if (balHex) {
            const raw = parseInt(balHex, 16);
            result.wallet_balance     = (raw / Math.pow(10, decimals)).toLocaleString();
            result.wallet_balance_raw = raw.toString();
          }
        }
        return result;
      }
      default:
        return { error: `Unknown tool: ${name}` };
    }
  } catch (e) {
    return { error: e.message, tool: name };
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
async function pipeStream(upstream, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Transfer-Encoding', 'chunked');
  const reader = upstream.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
  } catch {}
  res.end();
}

// ── Main handler ──────────────────────────────────────────────────────────────
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin',  allowedOrigin(req));
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, Authorization');
  res.setHeader('x-orlix-proxy', '1');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')   return res.status(405).json({ error: 'Method not allowed' });

  const contentLength = parseInt(req.headers['content-length'] || '0', 10);
  if (contentLength > 2 * 1024 * 1024) return res.status(413).json({ error: 'Request too large' });

  // Abuse guard — stops anonymous bots from draining LLM credits
  const _lim = await checkLimits(req, { bucket: 'chat', perMin: 20, perDay: 300, globalDay: 8000 });
  if (_lim.blocked) return res.status(_lim.status).json({ error: { message: _lim.reason } });

  const bodyObj = typeof req.body === 'object' && req.body !== null
    ? req.body : JSON.parse(req.body || '{}');

  // ── Server-side caps (ignore client values that exceed these) ─────────────
  bodyObj.max_tokens = Math.min(Number(bodyObj.max_tokens) || 4096, 4096);

  const model    = (bodyObj.model || '').toLowerCase();
  const isMimo   = model.startsWith('mimo');
  const isVenice = model.startsWith('venice');
  const isClaude = model.startsWith('claude');

  // ── Model whitelist enforcement ─────────────────────────────────────────
  if (!ALLOWED_MODELS.has(bodyObj.model || '')) {
    return res.status(403).json({ error: { message: 'Model not available.' } });
  }

  // ── Mimo ─────────────────────────────────────────────────────────────────
  if (isMimo) {
    const key = process.env.MIMO_API_KEY || '';
    if (!key) return res.status(503).json({ error: { message: 'Service temporarily unavailable.' } });
    try {
      const noToolInstruction = 'IMPORTANT: Answer every question directly in plain text. Do NOT output any XML tags whatsoever — no <tool_call>, no <invoke>, no <function_calls>, no <parameter>, no XML of any kind. Never use function-calling syntax. Use only your own knowledge to answer.';
      let msgs = bodyObj.messages || [];
      if (msgs.length && msgs[0].role === 'system') {
        msgs = [{ ...msgs[0], content: noToolInstruction + '\n\n' + msgs[0].content }, ...msgs.slice(1)];
      } else {
        msgs = [{ role: 'system', content: noToolInstruction }, ...msgs];
      }
      const body = { model: bodyObj.model, messages: msgs, max_tokens: bodyObj.max_tokens || 4096 };
      if (bodyObj.temperature != null) body.temperature = bodyObj.temperature;
      if (bodyObj.stream) {
        body.stream = true;
        const r = await fetch('https://api.xiaomimimo.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify(body),
        });
        if (!r.ok) return res.status(r.status).json({ error: { message: 'Mimo error' } });
        return pipeStream(r, res);
      }
      const r = await fetch('https://api.xiaomimimo.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify(body),
      });
      return res.status(r.status).setHeader('Content-Type', 'application/json').send(await r.text());
    } catch (e) { return res.status(502).json({ error: { message: 'Mimo error: ' + e.message } }); }
  }

  // ── Venice ───────────────────────────────────────────────────────────────
  // OpenAI-compatible, open-source models, no data retention, uncensored.
  if (isVenice) {
    const key = process.env.VENICE_API_KEY || '';
    if (!key) return res.status(503).json({ error: { message: 'Service temporarily unavailable.' } });
    try {
      // Frontend ids are prefixed "venice/<realId>" so they route here; strip
      // the prefix to get the actual Venice model name (e.g. venice-uncensored).
      const veniceModel = (bodyObj.model || '').replace(/^venice\//, '');
      const body = {
        model:      veniceModel,
        messages:   bodyObj.messages || [],
        max_tokens: bodyObj.max_tokens || 4096,
      };
      if (bodyObj.temperature != null) body.temperature = bodyObj.temperature;
      const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key };
      if (bodyObj.stream) {
        body.stream = true;
        const r = await fetch('https://api.venice.ai/api/v1/chat/completions', {
          method: 'POST', headers, body: JSON.stringify(body),
        });
        if (!r.ok) {
          const errText = await r.text();
          let msg = errText;
          try { msg = JSON.parse(errText).error?.message || errText; } catch {}
          return res.status(r.status).json({ error: { message: 'Venice: ' + msg } });
        }
        return pipeStream(r, res);
      }
      const r = await fetch('https://api.venice.ai/api/v1/chat/completions', {
        method: 'POST', headers, body: JSON.stringify(body),
      });
      const text = await r.text();
      if (!r.ok) {
        let msg = text;
        try { msg = JSON.parse(text).error?.message || text; } catch {}
        return res.status(r.status).json({ error: { message: 'Venice: ' + msg } });
      }
      return res.status(200).setHeader('Content-Type', 'application/json').send(text);
    } catch (e) { return res.status(502).json({ error: { message: 'Venice error: ' + e.message } }); }
  }

  // ── All other models → Bankr LLM Gateway ─────────────────────────────────
  const lllKey = process.env.BANKR_LLM_KEY || '';
  if (!lllKey) return res.status(503).json({ error: { message: 'Service temporarily unavailable.' } });

  const bankrHeaders = {
    'Content-Type': 'application/json',
    'X-API-Key':    lllKey,
  };

  // Claude → Anthropic format via Bankr gateway (keeps Base MCP tool loop)
  if (isClaude) {
    function toAnthropicMessages(messages) {
      return messages.filter(m => m.role !== 'system').map(m => {
        if (!Array.isArray(m.content)) return m;
        return {
          ...m,
          content: m.content.map(block => {
            if (block.type === 'image_url' && block.image_url?.url?.startsWith('data:')) {
              const [header, data] = block.image_url.url.split(',');
              const media_type = header.match(/data:([^;]+)/)?.[1] || 'image/jpeg';
              return { type: 'image', source: { type: 'base64', media_type, data } };
            }
            return block;
          })
        };
      });
    }

    try {
      const body = {
        model:      bodyObj.model,
        messages:   toAnthropicMessages(bodyObj.messages || []),
        max_tokens: bodyObj.max_tokens || 4096,
        // Tools: web, GitHub, DexScreener, and X Layer onchain read tools.
        tools:      ALL_TOOLS,
      };
      if (bodyObj.system)      body.system      = bodyObj.system;
      if (bodyObj.temperature) body.temperature = bodyObj.temperature;

      let r    = await fetch('https://llm.bankr.bot/v1/messages', { method: 'POST', headers: bankrHeaders, body: JSON.stringify(body) });
      let text = await r.text();

      if (!r.ok) {
        let msg = text;
        try { msg = JSON.parse(text).error?.message || text; } catch {}
        return res.status(r.status).json({ error: { message: 'Claude (Bankr): ' + msg } });
      }

      let data = JSON.parse(text);

      // Tool use agentic loop — up to 5 rounds
      let round = 0;
      while (data.stop_reason === 'tool_use' && round < 5) {
        round++;
        const toolUseBlocks = data.content.filter(b => b.type === 'tool_use');
        const toolResults = await Promise.all(
          toolUseBlocks.map(async b => ({
            type:        'tool_result',
            tool_use_id: b.id,
            content:     JSON.stringify(await executeTool(b.name, b.input)),
          }))
        );
        body.messages = [
          ...body.messages,
          { role: 'assistant', content: data.content },
          { role: 'user',      content: toolResults },
        ];
        r    = await fetch('https://llm.bankr.bot/v1/messages', { method: 'POST', headers: bankrHeaders, body: JSON.stringify(body) });
        text = await r.text();
        if (!r.ok) {
          let msg = text;
          try { msg = JSON.parse(text).error?.message || text; } catch {}
          return res.status(r.status).json({ error: { message: 'Claude tool loop (Bankr): ' + msg } });
        }
        data = JSON.parse(text);
      }
      return res.status(200).setHeader('Content-Type', 'application/json').send(JSON.stringify(data));
    } catch (e) {
      return res.status(502).json({ error: { message: 'Claude error: ' + e.message } });
    }
  }

  // All non-Claude, non-Mimo models → OpenAI-compatible via Bankr gateway
  try {
    // Strip groq- prefix — Bankr gateway uses the base model name
    const resolvedModel = model.startsWith('groq-') ? bodyObj.model.slice(5) : bodyObj.model;
    const body = {
      model:      resolvedModel,
      messages:   bodyObj.messages || [],
      max_tokens: bodyObj.max_tokens || 4096,
    };
    if (bodyObj.temperature != null) body.temperature = bodyObj.temperature;
    if (bodyObj.stream) {
      body.stream = true;
      const r = await fetch('https://llm.bankr.bot/v1/chat/completions', {
        method: 'POST', headers: bankrHeaders, body: JSON.stringify(body)
      });
      if (!r.ok) {
        const errText = await r.text();
        let msg = errText;
        try { msg = JSON.parse(errText).error?.message || errText; } catch {}
        return res.status(r.status).json({ error: { message: 'Bankr LLM: ' + msg } });
      }
      return pipeStream(r, res);
    }
    const r    = await fetch('https://llm.bankr.bot/v1/chat/completions', {
      method: 'POST', headers: bankrHeaders, body: JSON.stringify(body)
    });
    const text = await r.text();
    if (!r.ok) {
      let msg = text;
      try { msg = JSON.parse(text).error?.message || text; } catch {}
      return res.status(r.status).json({ error: { message: 'Bankr LLM: ' + msg } });
    }
    return res.status(200).setHeader('Content-Type', 'application/json').send(text);
  } catch (e) {
    return res.status(502).json({ error: { message: 'Bankr LLM error: ' + e.message } });
  }
};
