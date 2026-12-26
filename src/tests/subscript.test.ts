import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import MathText from '$lib/components/ui/MathText.svelte';
import FormulaBlock from '$lib/components/ui/FormulaBlock.svelte';
import ResultCard from '$lib/components/ui/ResultCard.svelte';
import { splitSubscripts, spokenSubscripts, subscriptHtml } from '$lib/utils/subscript';

describe('splitSubscripts', () => {
  it('trennt Formelzeichen und Index', () => {
    expect(splitSubscripts('P_r = 5')).toEqual([{ text: 'P', sub: 'r' }, { text: ' = 5' }]);
    expect(splitSubscripts('ein f_max')).toEqual([{ text: 'ein f', sub: 'max' }]);
  });

  it('lässt Text ohne Formelzeichen ganz', () => {
    expect(splitSubscripts('λ = c / f')).toEqual([{ text: 'λ = c / f' }]);
    expect(splitSubscripts('')).toEqual([]);
  });

  it('verliert keinen Text', () => {
    const formula = 'P_r = P_t·G²·λ²·σ / ((4π)³·R⁴)';
    const joined = splitSubscripts(formula)
      .map((part) => part.text + (part.sub ? `_${part.sub}` : ''))
      .join('');
    expect(joined).toBe(formula);
  });
});

describe('subscriptHtml', () => {
  it.each([
    ['4·h_t·h_r/λ', '4·h<sub>t</sub>·h<sub>r</sub>/λ'],
    ['f_d/f', 'f<sub>d</sub>/f'],
    ['R_c/R_b', 'R<sub>c</sub>/R<sub>b</sub>'],
    ['±v_u', '±v<sub>u</sub>'],
    ['√(N_e)', '√(N<sub>e</sub>)'],
    ['f_U(K)', 'f<sub>U</sub>(K)'],
    ['N_e,max', 'N<sub>e,max</sub>'],
    ['f_max, f_b.', 'f<sub>max</sub>, f<sub>b</sub>.'],
    ['τ_komprimiert', 'τ<sub>komprimiert</sub>'],
    ['U_dBµV', 'U<sub>dBµV</sub>'],
    ['Δf_max', 'Δf<sub>max</sub>'],
    ['SNR_dB', 'SNR<sub>dB</sub>'],
    ['K_0', 'K<sub>0</sub>']
  ])('setzt %s tief', (input, expected) => {
    expect(subscriptHtml(input)).toBe(expected);
  });

  it.each(['max_range', 'BW_HZ', 'MODE_S', 'a_b_c', 'f_max.ts', '#p_r', 'P1_P2', '_f_d', 'P_'])(
    'lässt %s stehen',
    (input) => {
      expect(subscriptHtml(input)).toBe(input);
    }
  );

  it('fasst Attribute und Quelltext nicht an', () => {
    const link = '<a href="/x/?a_b=1" title="P_r">P_r</a>';
    expect(subscriptHtml(link)).toBe('<a href="/x/?a_b=1" title="P_r">P<sub>r</sub></a>');
    expect(subscriptHtml('<code>P_r</code> und P_r')).toBe('<code>P_r</code> und P<sub>r</sub>');
    expect(subscriptHtml('<strong>P_r</strong>')).toBe('<strong>P<sub>r</sub></strong>');
  });
});

describe('spokenSubscripts', () => {
  it('ersetzt nur den Unterstrich im Formelzeichen', () => {
    expect(spokenSubscripts('P_r = P_t · max_range')).toBe('P r = P t · max_range');
  });
});

describe('Darstellung', () => {
  let app: Record<string, unknown> | undefined;

  afterEach(() => {
    if (app) void unmount(app);
    app = undefined;
    document.body.innerHTML = '';
  });

  it('MathText setzt keinen Leerraum zwischen Zeichen und Index', () => {
    app = mount(MathText, { target: document.body, props: { text: 'P_r = P_t·G' } });
    flushSync();
    expect(document.body.textContent?.trim()).toBe('Pr = Pt·G');
    expect([...document.querySelectorAll('sub')].map((el) => el.textContent)).toEqual(['r', 't']);
  });

  it('FormulaBlock liest die Formel ohne Unterstrich vor', () => {
    app = mount(FormulaBlock, {
      target: document.body,
      props: { formula: 'f_d = 2·v·f / c', variables: [{ symbol: 'f_d', meaning: 'Doppler' }] }
    });
    flushSync();
    expect(document.querySelector('[role="math"]')?.getAttribute('aria-label')).toBe(
      'f d = 2·v·f / c'
    );
    expect(document.querySelectorAll('sub')).toHaveLength(2);
  });

  it('ResultCard setzt Beschriftung und Hinweis tief', () => {
    app = mount(ResultCard, {
      target: document.body,
      props: { label: 'Wirkfläche A_eff', value: '1', hint: 'v_u = λ · PRF / 4' }
    });
    flushSync();
    expect(document.querySelectorAll('sub')).toHaveLength(2);
    expect(document.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Wirkfläche A eff kopieren'
    );
  });
});
