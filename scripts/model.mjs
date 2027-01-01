#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {resolveModel} from './model-config.mjs';
import {t3ModelSelection} from './t3-model.mjs';

try {
  const {values} = parseArgs({options: {
    role: {type: 'string'}, harness: {type: 'string'}, profile: {type: 'string'},
    model: {type: 'string'}, reasoning: {type: 'string'}, config: {type: 'string'},
    catalog: {type: 'string'}, instance: {type: 'string'}, help: {type: 'boolean'},
  }});
  if (values.help) {
    console.log('node scripts/model.mjs --role <implementation|verifier|ui-auditor|architect|captain> --harness <capy|pi-roam|t3-code> [--profile <perfil>] [--model <id>] [--reasoning <nivel|none>] [--config <ruta>] [--catalog <ruta|-> [--instance <id>]]');
  } else {
    const isT3 = values.harness === 't3-code';
    if (isT3 && !values.catalog) throw new Error('T3 Code requiere --catalog con la salida de orchestrator_capabilities.');
    if (!isT3 && (values.catalog !== undefined || values.instance !== undefined)) throw new Error('--catalog y --instance son para T3 Code.');
    const selection = resolveModel({...values, configPath: values.config});
    if (isT3) {
      const catalog = JSON.parse(readFileSync(values.catalog === '-' ? 0 : values.catalog, 'utf8'));
      console.log(JSON.stringify(t3ModelSelection(selection, catalog, values.instance)));
    } else {
      console.log(JSON.stringify(selection));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
