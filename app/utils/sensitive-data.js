import { tracked } from '@glimmer/tracking';

export const MASK = '*****';

// Labels of the entity types the anonymization service detects, in display order
export const ENTITY_LABELS = {
  PERSON: 'Namen',
  EMAIL_ADDRESS: 'E-mailadressen',
  PHONE_NUMBER: 'Telefoonnummers',
  BE_ADDRESS: 'Adressen',
  DATE_OF_BIRTH: 'Geboortedata',
  BELGIAN_NATIONAL_REGISTRY: 'Rijksregisternummers',
  IBAN_CODE: 'Rekeningnummers',
  CREDIT_CARD: 'Kredietkaartnummers',
  BE_ENTERPRISE_NUMBER: 'Ondernemingsnummers',
  BE_LICENSE_PLATE: 'Nummerplaten',
};

const ELEMENT_LABELS = {
  participant: 'Pool',
  lane: 'Lane',
  task: 'Taak',
  userTask: 'Taak',
  manualTask: 'Taak',
  serviceTask: 'Taak',
  sendTask: 'Taak',
  receiveTask: 'Taak',
  scriptTask: 'Taak',
  businessRuleTask: 'Taak',
  callActivity: 'Taak',
  subProcess: 'Subproces',
  startEvent: 'Start',
  endEvent: 'Einde',
  intermediateCatchEvent: 'Gebeurtenis',
  intermediateThrowEvent: 'Gebeurtenis',
  boundaryEvent: 'Gebeurtenis',
  exclusiveGateway: 'Beslissing',
  inclusiveGateway: 'Beslissing',
  parallelGateway: 'Splitsing',
  eventBasedGateway: 'Beslissing',
  sequenceFlow: 'Pijl',
  messageFlow: 'Bericht',
  dataObjectReference: 'Gegevensobject',
  dataStoreReference: 'Gegevensopslag',
  textAnnotation: 'Notitie',
  categoryValue: 'Groep',
};

const LOCATION_LABELS = {
  documentation: 'documentatie',
};

/** Where a result was found, e.g. 'Taak "Aanvraag controleren" (documentatie)'. */
export function describeLocation(result) {
  const element = ELEMENT_LABELS[result.element_type] ?? 'Element';
  const name =
    result.element_name && result.location !== 'name'
      ? ` "${truncate(result.element_name, 40)}"`
      : '';
  const location = LOCATION_LABELS[result.location];
  return `${element}${name}${location ? ` (${location})` : ''}`;
}

function truncate(text, length) {
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

export function isBpmnFileWrapper(fileWrapper) {
  return fileWrapper?.name?.toLowerCase().endsWith('.bpmn');
}

/** The review of one BPMN file: what was found, and what the user wants to anonymize. */
export class SensitiveDataReview {
  @tracked selected;
  @tracked maskedFileWrapper = null;

  constructor(fileWrapper, xml, results) {
    this.fileWrapper = fileWrapper;
    this.xml = xml;
    this.results = results;
    // Everything is ticked by default
    this.selected = [...results];
  }

  get name() {
    return this.fileWrapper.name;
  }

  get rejected() {
    return this.results.filter((result) => !this.selected.includes(result));
  }

  get hasSelection() {
    return this.selected.length > 0;
  }

  get groups() {
    const known = Object.keys(ENTITY_LABELS);
    const entities = [...new Set(this.results.map((r) => r.entity))].sort(
      (a, b) =>
        (known.indexOf(a) + 1 || known.length + 1) -
        (known.indexOf(b) + 1 || known.length + 1),
    );
    return entities.map((entity) => ({
      entity,
      label: ENTITY_LABELS[entity] ?? entity,
      results: this.results
        .filter((r) => r.entity === entity)
        .sort((a, b) =>
          a.match.localeCompare(b.match, 'nl', {
            sensitivity: 'base',
            numeric: true,
          }),
        ),
    }));
  }

  get markedElementIds() {
    return [...new Set(this.results.flatMap((r) => r.element_ids ?? [r.id]))];
  }

  isSelected(result) {
    return this.selected.includes(result);
  }

  toggle(result, checked) {
    const others = this.selected.filter((r) => r !== result);
    this.selected = checked ? [...others, result] : others;
    this.maskedFileWrapper = null;
  }

  selectAll(checked) {
    this.setSelected(this.results, checked);
  }

  /** 'all', 'none' or 'some': how many of the given results are ticked. */
  selectionState(results) {
    const count = results.filter((r) => this.selected.includes(r)).length;
    if (count === 0) return 'none';
    return count === results.length ? 'all' : 'some';
  }

  /** Tick or untick the given results, leaving the others as they are. */
  setSelected(results, checked) {
    const others = this.selected.filter((r) => !results.includes(r));
    this.selected = checked ? [...others, ...results] : others;
    this.maskedFileWrapper = null;
  }
}
