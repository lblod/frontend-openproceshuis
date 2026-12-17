import Service from '@ember/service';

// Only what the service needs to find a result again; keeps the request small
const toPointer = ({ id, location, start, end, match, entity }) => ({
  id,
  location,
  start,
  end,
  match,
  entity,
});

/**
 * Talks to the anonymization service, which finds personal data in BPMN files and masks the
 * items a user approves. Errors are thrown (with the service's error code, if any) so the
 * caller can decide how to report them.
 */
export default class SensitiveDataService extends Service {
  async identify(file, fileName) {
    const formData = new FormData();
    formData.append('file', file, fileName);
    const response = await this.#post('/anonymization/bpmn/identify', formData);
    const body = await response.json();
    return body.pii_results ?? [];
  }

  async anonymize(file, fileName, approved, rejected) {
    const formData = new FormData();
    formData.append('file', file, fileName);
    formData.append('pointers', JSON.stringify(approved.map(toPointer)));
    formData.append('rejected', JSON.stringify(rejected.map(toPointer)));
    const response = await this.#post(
      '/anonymization/bpmn/anonymize',
      formData,
    );
    return await response.blob();
  }

  async #post(url, body) {
    const response = await fetch(url, { method: 'POST', body });
    if (!response.ok) {
      let code;
      try {
        code = (await response.json()).errors?.[0]?.code;
      } catch {
        code = undefined;
      }
      const error = new Error(`${url} failed with HTTP ${response.status}`);
      error.code = code;
      throw error;
    }
    return response;
  }
}
