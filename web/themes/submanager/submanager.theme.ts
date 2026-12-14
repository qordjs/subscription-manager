// The submanager theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in submanager.settings.json and the generated submanager.settings.ts;
// change them with `astryx experimental theme editor set submanager ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {submanagerSettings} from './submanager.settings';

export const submanagerTheme = defineTheme({
  extends: submanagerSettings,
  name: 'submanager',
});
