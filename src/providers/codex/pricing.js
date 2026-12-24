"use strict";

// $ per million tokens, from https://developers.openai.com/api/docs/pricing.
// cachedInput is an absolute rate (not a multiplier). The -pro models have no
// cached-input discount, so their cachedInput equals the input rate.
// `long: true` models bill the whole request at LONG_* multiples once its
// input (cached included) exceeds LONG_CONTEXT_ABOVE tokens.
const LONG_CONTEXT_ABOVE = 272000;
const LONG_INPUT_MULT = 2;
const LONG_OUTPUT_MULT = 1.5;

const PRICING = [
  { match: /^gpt-6\.[23]-astra/, input: 8, cachedInput: 0.4, output: 40, long: true },
  { match: /^gpt-6-astra/, input: 10, cachedInput: 1, output: 50, long: true },
  { match: /^gpt-6\.[12]-sol/, input: 2, cachedInput: 0.1, output: 10, long: true },
  { match: /^gpt-6-sol/, input: 2, cachedInput: 0.2, output: 10, long: true },
  { match: /^gpt-6\.1-terra/, input: 1, cachedInput: 0.05, output: 5, long: true },
  { match: /^gpt-6-luna/, input: 0.1, cachedInput: 0.01, output: 0.5, long: true },
  { match: /^gpt-5\.6-sol/, input: 5, cachedInput: 0.5, output: 30, long: true },
  { match: /^gpt-5\.6-terra/, input: 2, cachedInput: 0.2, output: 12, long: true },
  { match: /^gpt-5\.6-luna/, input: 0.2, cachedInput: 0.02, output: 1.2, long: true },
  { match: /^gpt-5\.5-pro/, input: 30, cachedInput: 30, output: 180, long: true },
  { match: /^gpt-5\.5/, input: 5, cachedInput: 0.5, output: 30, long: true },
  { match: /^gpt-5\.4-mini/, input: 0.75, cachedInput: 0.075, output: 4.5 },
  { match: /^gpt-5\.4-nano/, input: 0.2, cachedInput: 0.02, output: 1.25 },
  { match: /^gpt-5\.4-pro/, input: 30, cachedInput: 30, output: 180, long: true },
  { match: /^gpt-5\.4/, input: 2.5, cachedInput: 0.25, output: 15, long: true },
  { match: /^gpt-5\.3-codex/, input: 1.75, cachedInput: 0.175, output: 14 },
  { match: /^gpt-5\.2-pro/, input: 21, cachedInput: 21, output: 168 },
  { match: /^gpt-5\.2/, input: 1.75, cachedInput: 0.175, output: 14 },
  { match: /^gpt-5-pro/, input: 15, cachedInput: 15, output: 120 },
  { match: /^gpt-5-mini/, input: 0.25, cachedInput: 0.025, output: 2 },
  { match: /^gpt-5-nano/, input: 0.05, cachedInput: 0.005, output: 0.4 },
  // gpt-5, gpt-5.1 and their -codex variants (same published rates)
  { match: /^gpt-5/, input: 1.25, cachedInput: 0.125, output: 10 },
];

function findRate(model) {
  if (!model) return null;
  const hit = PRICING.find((p) => p.match.test(model));
  return hit || null;
}

/**
 * usage: Codex token_count shape — { input_tokens, cached_input_tokens,
 * output_tokens }. input_tokens INCLUDES the cached portion.
 * Returns { costUsd: number|null, rateKnown: boolean }
 */
function costForUsage(model, usage) {
  const rate = findRate(model);
  if (!rate || !usage) return { costUsd: null, rateKnown: false };

  const input = usage.input_tokens || 0;
  const cached = Math.min(usage.cached_input_tokens || 0, input);
  const output = usage.output_tokens || 0;

  const long = rate.long && input > LONG_CONTEXT_ABOVE;
  const inputMult = long ? LONG_INPUT_MULT : 1;
  const outputMult = long ? LONG_OUTPUT_MULT : 1;

  const cost =
    ((input - cached) * rate.input * inputMult) / 1e6 +
    (cached * rate.cachedInput * inputMult) / 1e6 +
    (output * rate.output * outputMult) / 1e6;

  return { costUsd: cost, rateKnown: true };
}

module.exports = { costForUsage, findRate };
