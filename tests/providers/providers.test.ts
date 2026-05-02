import { describe, it, expect } from 'vitest';
import { openaiParser } from '../../src/providers/openai';
import { anthropicParser } from '../../src/providers/anthropic';
import { geminiParser } from '../../src/providers/gemini';
import { deepseekParser } from '../../src/providers/deepseek';
import { detectProvider } from '../../src/providers/detector';

import openaiFixture from '../fixtures/openai-response.json';
import anthropicFixture from '../fixtures/anthropic-response.json';
import geminiFixture from '../fixtures/gemini-response.json';
import deepseekFixture from '../fixtures/deepseek-response.json';

describe('Provider Parsers', () => {
  describe('OpenAI Parser', () => {
    it('should parse usage from OpenAI response', () => {
      const usage = openaiParser.parseUsage(openaiFixture);
      expect(usage).not.toBeNull();
      expect(usage!.inputTokens).toBe(150);
      expect(usage!.outputTokens).toBe(50);
      expect(usage!.reasoningTokens).toBe(10);
      expect(usage!.totalTokens).toBe(200);
    });

    it('should parse model name', () => {
      const model = openaiParser.parseModel(openaiFixture);
      expect(model).toBe('gpt-4o-2024-11-20');
    });

    it('should return null for missing usage', () => {
      const usage = openaiParser.parseUsage({});
      expect(usage).toBeNull();
    });
  });

  describe('Anthropic Parser', () => {
    it('should parse usage from Anthropic response', () => {
      const usage = anthropicParser.parseUsage(anthropicFixture);
      expect(usage).not.toBeNull();
      expect(usage!.inputTokens).toBe(120);
      expect(usage!.outputTokens).toBe(80);
      expect(usage!.cachedTokens).toBe(5200); // 5000 + 200
    });

    it('should parse model name', () => {
      const model = anthropicParser.parseModel(anthropicFixture);
      expect(model).toBe('claude-3-5-sonnet-20241022');
    });
  });

  describe('Gemini Parser', () => {
    it('should parse usage from Gemini response', () => {
      const usage = geminiParser.parseUsage(geminiFixture);
      expect(usage).not.toBeNull();
      expect(usage!.inputTokens).toBe(200);
      expect(usage!.outputTokens).toBe(100);
      expect(usage!.cachedTokens).toBe(50);
      expect(usage!.reasoningTokens).toBe(25);
    });

    it('should parse model version', () => {
      const model = geminiParser.parseModel(geminiFixture);
      expect(model).toBe('gemini-2.5-flash');
    });
  });

  describe('DeepSeek Parser', () => {
    it('should parse usage from DeepSeek response', () => {
      const usage = deepseekParser.parseUsage(deepseekFixture);
      expect(usage).not.toBeNull();
      expect(usage!.inputTokens).toBe(300);
      expect(usage!.outputTokens).toBe(150);
      expect(usage!.cachedTokens).toBe(300); // 100 + 200
      expect(usage!.reasoningTokens).toBe(30);
    });
  });
});

describe('Provider Detector', () => {
  it('should detect Gemini from usageMetadata', () => {
    expect(detectProvider(geminiFixture)).toBe('gemini');
  });

  it('should detect Anthropic from input_tokens', () => {
    expect(detectProvider(anthropicFixture)).toBe('anthropic');
  });

  it('should detect OpenAI from prompt_tokens', () => {
    expect(detectProvider(openaiFixture)).toBe('openai');
  });

  it('should detect DeepSeek from model name', () => {
    expect(detectProvider(deepseekFixture)).toBe('deepseek');
  });

  it('should return null for empty object', () => {
    expect(detectProvider({})).toBeNull();
  });
});
