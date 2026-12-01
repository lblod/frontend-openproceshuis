import Component from '@glimmer/component';

import { action } from '@ember/object';
import { service } from '@ember/service';
import { task } from 'ember-concurrency';

export default class ConfigurableColumnsModal extends Component {
  @service('column-configuration') columnConfigurationService;
  @service toaster;

  @action
  cancelConfiguration() {
    this.columnConfigurationService.revertConfiguration();
    this.args.closeModal?.();
  }

  saveConfigurationTask = task({ drop: true }, async () => {
    try {
      await this.columnConfigurationService.saveConfigurationTask.perform();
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
