const effortOptions = new Set(['thought_level', 'effort', 'reasoningEffort', 'reasoning_effort', 'thinking_level']);

export function t3ModelSelection({model_id, reasoning_mode, driver_kind}, catalog, instanceId) {
  if (!Array.isArray(catalog?.providers)) throw new Error('El catálogo debe contener providers de orchestrator_capabilities.');

  const matches = catalog.providers.filter(provider =>
    typeof provider?.providerInstanceId === 'string'
    && (!instanceId || provider.providerInstanceId === instanceId)
    && (!driver_kind || provider.driverKind === driver_kind)
    && provider.models?.some(model => model.id === model_id),
  );
  const candidates = matches.filter(provider => !provider.constraints?.includes('Provider instance is disabled.'));
  if (candidates.length === 0) {
    if (matches.length > 0) {
      const disabled = matches.map(provider => provider.providerInstanceId).join(', ');
      throw new Error(`Instancias de T3 Code deshabilitadas para ${model_id}: ${disabled}.`);
    }
    const route = driver_kind ? ` mediante ${driver_kind}` : '';
    throw new Error(`T3 Code no ofrece ${model_id}${route} en la instancia solicitada o habilitada.`);
  }
  if (candidates.length > 1) throw new Error(`Elegí --instance entre: ${candidates.map(provider => provider.providerInstanceId).join(', ')}.`);

  const provider = candidates[0];
  const models = provider.models.filter(entry => entry.id === model_id);
  if (models.length !== 1) throw new Error(`ID de modelo ${model_id} duplicado en ${provider.providerInstanceId}.`);
  const selection = {instanceId: provider.providerInstanceId, model: model_id};
  if (reasoning_mode === null) return selection;

  const options = (models[0].options ?? []).filter(option =>
    effortOptions.has(option.id) && Array.isArray(option.values) && option.values.includes(reasoning_mode),
  );
  if (options.length !== 1) throw new Error(`${model_id} no ofrece un ajuste inequívoco para el esfuerzo ${reasoning_mode} en ${selection.instanceId}.`);
  return {...selection, options: {[options[0].id]: reasoning_mode}};
}
