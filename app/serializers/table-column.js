import ApplicationSerializer from './application';

export default class TableColumnSerializer extends ApplicationSerializer {
  // The user can only write three properties of the model to the database, the rest is read-only
  attrs = {
    order: { serialize: true },
    isVisible: { serialize: true },
    isFixed: { serialize: true },

    helpText: { serialize: false },
    isSortable: { serialize: false },
    isDefault: { serialize: false },
    field: { serialize: false },
    tooltipFor: { serialize: false },
    iconFor: { serialize: false },
  };
}
