import Component from '@glimmer/component';

import { action } from '@ember/object';
import { service } from '@ember/service';
import { task } from 'ember-concurrency';

export default class ConfigurableColumnsModal extends Component {
  @service('column-configuration') columnConfigurationService;
  @service toaster;

  get isSaveDisabled() {
    return !this.columnConfigurationService.isConfigurationChanged;
  }

  @action
  cancelConfiguration() {
    this.columnConfigurationService.revertConfiguration();
    this.args.closeModal?.();
  }

  saveConfigurationTask = task({ drop: true }, async () => {
    try {
      await this.columnConfigurationService.saveConfiguration();
      this.args.closeModal?.();
    } catch {
      this.toaster.error(
        'Er liep iets mis bij het bewaren van de configuratie',
        'Kolommen',
        {
          timeOut: 5000,
        },
      );
    }
  });
}
