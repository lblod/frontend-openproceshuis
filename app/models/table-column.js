import Model, { attr, belongsTo } from '@ember-data/model';

export default class TableColumnModel extends Model {
  @attr('number') order;
  @attr('boolean', { allowNull: true }) isVisible;

  @attr('string') helpText;
  @attr('boolean') isSortable;
  @attr('boolean') isDefault;
  @attr('boolean') isFixed;

  @belongsTo('field', { async: true, inverse: null }) field;
  @belongsTo('field', { async: true, inverse: null }) tooltipFor;
  @belongsTo('field', { async: true, inverse: null }) iconFor;

  resetToDefaults() {
    this.order = null;
    this.isVisible = null;
    this.isFixed = null;
  }
}
