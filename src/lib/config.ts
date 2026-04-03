import path from 'path';
import fs from 'fs';
import yaml from 'js-yaml';

interface JohriConfig {
  data_path: string;
}

function loadConfig(): JohriConfig {
  const configArg = process.env.JOHRI_CONFIG;

  if (configArg) {
    const resolved = path.resolve(configArg);

    // If JOHRI_CONFIG points to a directory, use it directly as data_path
    try {
      const stat = fs.statSync(resolved);
      if (stat.isDirectory()) {
        return { data_path: resolved };
      }
    } catch {
      // path doesn't exist yet — fall through to config file parsing
    }

    // Otherwise treat it as a YAML config file
    try {
      const raw = fs.readFileSync(resolved, 'utf-8');
      const parsed = yaml.load(raw) as Partial<JohriConfig>;
      if (parsed?.data_path) {
        return {
          data_path: path.resolve(path.dirname(resolved), parsed.data_path),
        };
      }
      console.warn(`[johri] Config file at ${resolved} has no data_path — using default ./data`);
    } catch (e) {
      console.warn(`[johri] Could not read config file ${resolved}:`, (e as Error).message);
    }
  }

  return {
    data_path: path.join(process.cwd(), 'data'),
  };
}

export const config = loadConfig();
