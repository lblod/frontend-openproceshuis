import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { keepLatestTask } from 'ember-concurrency';

export default class ReportingRoute extends Route {
  @service store;
  @service currentSession;
  @service session;
  @service router;

  queryParams = {
    page: { refreshModel: true },
    sort: { refreshModel: true },
  };

  beforeModel(transition) {
    this.session.requireAuthentication(transition, 'auth.login');

    if (!this.currentSession.isAdmin) {
      this.session.clearAfterLoginRoute();
      this.router.transitionTo('unauthorized');
    }
  }

  async model(params) {
    return {
      loadReportsTaskInstance: this.loadReportsTask.perform(params),
      loadedReports: this.loadReportsTask.lastSuccessful?.value,
    };
  }

  deactivate() {
    this.loadReportsTask.cancelAll();
  }

  loadReportsTask = keepLatestTask({}, async (params) => {
    let query = {
      page: {
        number: params.page,
        size: params.size,
      },
      include: 'file',
    };

    if (params.sort) {
      const isDescending = params.sort.startsWith('-');

      const fieldName = isDescending ? params.sort.substring(1) : params.sort;

      let sortValue = `:no-case:${fieldName}`;
      if (isDescending) sortValue = `-${sortValue}`;

      query.sort = sortValue;
    }

    return await this.store.query('report', query);
  });
}
