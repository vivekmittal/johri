import path from 'path';
import fs from 'fs';
import yaml from 'js-yaml';

interface JohriConfig {
  data_path: string;
}

function loadConfig(): JohriConfig {
  const configFile = process.env.JOHRI_CONFIG;

  if (configFile) {
    try {
      const resolved = path.resolve(configFile);
      const raw = fs.readFileSync(resolved, 'utf-8');
      const parsed = yaml.load(raw) as Partial<JohriConfig>;
      if (parsed?.data_path) {
        // data_path in config is relative to the config file's directory
        return {
          data_path: path.resolve(path.dirname(resolved), parsed.data_path),
        };
      }
    } catch (e) {
      console.warn(`[johri] Could not load config from JOHRI_CONFIG=${configFile}:`, e);
    }
  }

  return {
    data_path: path.join(process.cwd(), 'data'),
  };
}

// Loaded once at startup
export const config = loadConfig();
