import {readFileSync} from 'node:fs';

const defaults = new URL('../config/models.json', import.meta.url);
const roles = ['implementation', 'verifier', 'ui-auditor', 'architect', 'captain'];
const harnesses = ['capy', 'pi-roam', 't3-code'];
const defaultProfile = 'default';

function validEffort(value) {
  return typeof value === 'string' && /^[a-z][a-z0-9_-]*$/.test(value);
}

export function validEffortList(values) {
  return Array.isArray(values) && values.every(validEffort);
}

export function resolveModel({
  role, harness, profile = process.env.RSTACK_MODEL_PROFILE,
  model, reasoning, configPath = process.env.RSTACK_MODELS_CONFIG,
}) {
  if (!roles.includes(role)) throw new Error(`Rol inválido: ${role}. Usá ${roles.join(', ')}.`);
  if (!harnesses.includes(harness))
    throw new Error(`Plataforma inválida: ${harness}.`);

  const bundled = JSON.parse(readFileSync(defaults, 'utf8'));
  const overrides = configPath ? JSON.parse(readFileSync(configPath, 'utf8')) : {};
  const config = {...bundled, ...overrides};
  const profiles = {...bundled.profiles, ...overrides.profiles};
  const source = role === 'ui-auditor' ? 'verifier' : role;
  const effortRole = role === 'captain' ? 'architect' : source;
  if (model !== undefined) profile = defaultProfile;
  profile ??= config.role_profiles?.[role] ?? config.role_profiles?.[source] ?? defaultProfile;
  const base = {...bundled[source], ...config[source], ...config[role]};
  const family = profile === defaultProfile || !Object.hasOwn(profiles, profile) ? undefined : {
    ...bundled.profiles[profile], ...profiles[profile],
    roles: {...bundled.profiles[profile]?.roles, ...profiles[profile].roles},
    targets: {...bundled.profiles[profile]?.targets, ...profiles[profile].targets},
  };
  if (profile !== defaultProfile && !family) throw new Error(`Perfil de modelo desconocido: ${profile}.`);

  const bundledTarget = bundled.profiles[profile]?.targets?.[harness];
  const configuredTarget = family?.targets?.[harness];
  const target = typeof configuredTarget === 'string' ? {model_id: configuredTarget} : configuredTarget;

  let modelId = model;
  if (modelId === undefined) {
    if (family) {
      modelId = target?.model_id ?? (harness === 't3-code' ? family.model_id : undefined);
      if (!modelId) throw new Error(`Configurá profiles.${profile}.targets.${harness} con el ID de esa plataforma, o pasalo con --model.`);
    } else if (harness === 't3-code') {
      modelId = base.targets?.[harness];
      if (!modelId) throw new Error('Elegí un perfil o pasá con --model el ID del catálogo de T3 Code.');
    } else {
      modelId = base?.targets?.[harness] ?? base?.model_id;
    }
  }
  if (typeof modelId !== 'string' || !modelId.trim() || modelId.startsWith('-') || /\s/.test(modelId))
    throw new Error(`ID de modelo inválido para ${role} en ${harness}.`);

  // An explicit native ID keeps the runtime’s effort defaults unless the caller supplies an effort.
  let effort = reasoning;
  if (effort === undefined && model === undefined) {
    const roleEfforts = {...family?.roles, ...bundledTarget?.roles, ...target?.roles};
    effort = family
      ? (Object.hasOwn(roleEfforts, role) ? roleEfforts[role] : roleEfforts[effortRole])
      : base.reasoning_mode;
  }
  if (effort === 'none') effort = null;
  if (effort != null && !validEffort(effort))
    throw new Error(`Esfuerzo inválido para ${role}: ${effort}.`);
  const levels = target?.reasoning_modes === undefined ? family?.reasoning_modes : target.reasoning_modes;
  if (family && effort != null && (!validEffortList(levels) || !levels.includes(effort)))
    throw new Error(`${profile} no admite el nivel ${effort} en rstack.`);

  const selection = {model_id: modelId, reasoning_mode: effort ?? null};
  const driverKind = target?.driver_kind ?? bundledTarget?.driver_kind;
  if (harness === 't3-code' && driverKind !== undefined) {
    if (typeof driverKind !== 'string' || !driverKind.trim())
      throw new Error(`Tipo de proveedor T3 Code inválido para ${profile}.`);
    selection.driver_kind = driverKind;
  }
  return selection;
}
