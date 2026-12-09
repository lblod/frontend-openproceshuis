import Component from '@glimmer/component';
import { service } from '@ember/service';
import { restartableTask, timeout } from 'ember-concurrency';
import ENV from 'frontend-openproceshuis/config/environment';

export default class ProcessSelectByTitleComponent extends Component {
  @service store;

  loadProcessesTask = restartableTask(async (searchParams = '') => {
    if (!searchParams?.trim()) return;

    await timeout(200);

    const query = {
      filter: {
        title: searchParams,
        ':not:status': ENV.resourceStates.archived,
        ':not:is-versioned-resource': true,
      },
    };

    if (this.args.publisher) {
      query['filter[:or:][publisher][id]'] = this.args.publisher;
      query['filter[:or:][users][id]'] = this.args.publisher;
    }

    const result = await this.store.query('process', query);

    if (result) {
      return [...[searchParams], ...new Set(result.map((r) => r.title))];
    }
  });
}
