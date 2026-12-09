import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { dropTask } from 'ember-concurrency';
import { service } from '@ember/service';
import { getMessageForErrorCode } from 'frontend-openproceshuis/utils/error-messages';

export default class ProcessBlueprintCardComponent extends Component {
  @service toaster;
  @tracked edit = false;
  @tracked linkedBlueprintsChanged = false;

  get linkedBlueprints() {
    return this.args.process.linkedBlueprints || [];
  }

  get versionedLinkedBlueprints() {
    return this.args.versionedProcess?.linkedBlueprints || [];
  }

  @action
  toggleEdit() {
    this.edit = !this.edit;
  }

  @action
  resetModel() {
    this.linkedBlueprintsChanged = false;
    this.edit = false;
  }

  updateModel = dropTask(async (event) => {
    event.preventDefault();

    if (this.linkedBlueprintsChanged) {
      try {
        await this.args.process.save();
        this.linkedBlueprintsChanged = false;
        this.edit = false;
        this.args.onSaved?.();
        this.toaster.success('Proces succesvol bijgewerkt', 'Gelukt!', {
          timeOut: 5000,
        });
      } catch (error) {
        console.error(error);
        const errorMessage = getMessageForErrorCode('oph.updateModelFailed');
        this.toaster.error(errorMessage, 'Fout');
        this.resetModel();
      }
    } else {
      this.resetModel();
    }
  });

  @action
  setLinkedBlueprints(blueprintArray) {
    this.args.process.linkedBlueprints = blueprintArray;
    this.linkedBlueprintsChanged = true;
  }
}
