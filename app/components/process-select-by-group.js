import Component from '@glimmer/component';
import { A } from '@ember/array';
import { service } from '@ember/service';
import { restartableTask } from 'ember-concurrency';
import ENV from 'frontend-openproceshuis/config/environment';
import { tracked } from '@glimmer/tracking';

export default class ProcessSelectByGroupComponent extends Component {
  @service store;

  @tracked groups = A([]);

  loadGroupsTask = restartableTask(async () => {
    const processQuery = {
      'filter[:not:status]': ENV.resourceStates.archived,
      'filter[:not:is-versioned-resource]': true,
      include: 'publisher,relevant-administrative-units',
      page: { number: 0, size: 1000 }, //TODO: if OPH grows we should keep the size of this query in mind to prevent performance issues
    };

    if (this.args.classifications) {
      processQuery['filter[:or:][publisher][classification][:id:]'] =
        this.args.classifications;
      processQuery['filter[:or:][relevant-administrative-units][:id:]'] =
        this.args.classifications;
    }

    const processes = await this.store.query('process', processQuery);

    const groupIds = new Set();

    processes.forEach((process) => {
      if (process.publisher) {
        groupIds.add(process.publisher.id);
      }
    });

    const groupQuery = {
      page: {
        size: 1000,
      },
      'filter[id]': Array.from(groupIds).join(','),
      sort: ':no-case:name',
    };

    const result = await this.store.query('group', groupQuery);
    this.groups.clear();
    this.groups.pushObjects([...new Set(result.map((r) => r.name))]);
  });
}
