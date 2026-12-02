/**
 * Carga e validação dos parâmetros de jogo de inimigos e EPIs (`public/data/inimigos.json`, spec 005).
 */

export interface ParametrosInimigos {
  readonly versaoEsquema: 1;
  readonly pisaoVyPxQ: number;
  readonly alcanceEncontroM: number;
  readonly epi: {
    readonly invulneravelS: number;
    readonly repelenteS: number;
    readonly alcanceCaixaM: number;
  };
  readonly criaturas: {
    readonly tatuBola: {
      readonly velocidadeMS: number;
      readonly rolandoMS: number;
      readonly enroladoS: number;
      readonly gracaChuteS: number;
      readonly alcanceMiraM: number;
    };
    readonly queroQuero: {
      readonly gatilhoM: number;
      readonly rasanteMS: number;
      readonly alturaVooM: number;
      readonly pausaS: number;
    };
    readonly formigueiro: {
      readonly larguraM: number;
    };
    readonly pernilongos: {
      readonly gatilhoM: number;
      readonly velocidadeMS: number;
      readonly fugaMS: number;
      readonly amplitudeM: number;
      readonly frequenciaHz: number;
      readonly alturaBaseM: number;
    };
    readonly marimbondos: {
      readonly gatilhoM: number;
      readonly velocidadeMS: number;
      readonly fugaMS: number;
      readonly alturaCasaM: number;
    };
    readonly saci: {
      readonly gatilhoM: number;
      readonly velocidadeMS: number;
      readonly alcanceMiraM: number;
    };
    readonly boitata: {
      readonly velocidadeMS: number;
      readonly amplitudeM: number;
      readonly frequenciaHz: number;
      readonly patrulhaM: number;
      readonly alturaBaseM: number;
    };
    readonly mulaSemCabeca: {
      readonly gatilhoM: number;
      readonly velocidadeMS: number;
      readonly arenaM: number;
      readonly investidas: number;
      readonly pausaS: number;
    };
  };
}

export class ErroInimigos extends Error {
  override name = 'ErroInimigos';
}

function exigir(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new ErroInimigos(`inimigos.json: ${msg}`);
}

const pos = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const neg = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v < 0;
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function carregarParametrosInimigos(dado: unknown): ParametrosInimigos {
  exigir(obj(dado), 'objeto esperado.');
  exigir(dado.versaoEsquema === 1, 'versaoEsquema deve ser 1.');
  exigir(neg(dado.pisaoVyPxQ), 'pisaoVyPxQ deve ser negativo.');
  exigir(pos(dado.alcanceEncontroM), 'alcanceEncontroM deve ser > 0.');

  const epi = dado.epi;
  exigir(
    obj(epi) && pos(epi.invulneravelS) && pos(epi.repelenteS) && pos(epi.alcanceCaixaM),
    'epi inválido.',
  );

  const cr = dado.criaturas;
  exigir(obj(cr), 'criaturas ausente.');
  const tb = cr.tatuBola;
  exigir(
    obj(tb) &&
      pos(tb.velocidadeMS) &&
      pos(tb.rolandoMS) &&
      pos(tb.enroladoS) &&
      pos(tb.gracaChuteS) &&
      pos(tb.alcanceMiraM),
    'tatuBola inválido.',
  );
  const qq = cr.queroQuero;
  exigir(
    obj(qq) && pos(qq.gatilhoM) && pos(qq.rasanteMS) && pos(qq.alturaVooM) && pos(qq.pausaS),
    'queroQuero inválido.',
  );
  const fg = cr.formigueiro;
  exigir(obj(fg) && pos(fg.larguraM), 'formigueiro inválido.');
  const pn = cr.pernilongos;
  exigir(
    obj(pn) &&
      pos(pn.gatilhoM) &&
      pos(pn.velocidadeMS) &&
      pos(pn.fugaMS) &&
      pos(pn.amplitudeM) &&
      pos(pn.frequenciaHz) &&
      pos(pn.alturaBaseM),
    'pernilongos inválido.',
  );
  const mb = cr.marimbondos;
  exigir(
    obj(mb) && pos(mb.gatilhoM) && pos(mb.velocidadeMS) && pos(mb.fugaMS) && pos(mb.alturaCasaM),
    'marimbondos inválido.',
  );
  const sc = cr.saci;
  exigir(obj(sc) && pos(sc.gatilhoM) && pos(sc.velocidadeMS) && pos(sc.alcanceMiraM), 'saci inválido.');
  const bt = cr.boitata;
  exigir(
    obj(bt) &&
      pos(bt.velocidadeMS) &&
      pos(bt.amplitudeM) &&
      pos(bt.frequenciaHz) &&
      pos(bt.patrulhaM) &&
      pos(bt.alturaBaseM),
    'boitata inválido.',
  );
  const mc = cr.mulaSemCabeca;
  exigir(
    obj(mc) &&
      pos(mc.gatilhoM) &&
      pos(mc.velocidadeMS) &&
      pos(mc.arenaM) &&
      Number.isInteger(mc.investidas) &&
      (mc.investidas as number) >= 1 &&
      pos(mc.pausaS),
    'mulaSemCabeca inválido.',
  );

  return dado as unknown as ParametrosInimigos;
}
