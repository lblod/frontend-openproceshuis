import Model, { attr } from '@ember-data/model';

export default class FieldModel extends Model {
  @attr('string') key;
  @attr('string') context;
  @attr('string') label;
  @attr('string') category;
  @attr('number') order;
  @attr('string') resourcesPath;
}
