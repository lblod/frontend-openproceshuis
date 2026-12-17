import Component from '@glimmer/component';

import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

import { describeLocation, MASK } from '../../utils/sensitive-data';

/**
 * Shows what the anonymization service found in the uploaded BPMN files and lets the user
 * choose what to anonymize. The selection is kept on the SensitiveDataReview objects.
 *
 * @reviews: SensitiveDataReview[] (files in which something was found)
 * @failedFiles: [{ name, reason }] (files that could not be checked)
 * @anonymizationError: message shown when anonymizing failed
 */
export default class WizardSensitiveDataReview extends Component {
  mask = MASK;
  describeLocation = describeLocation;

  @tracked togglePreviews = [];

  get reviews() {
    return this.args.reviews ?? [];
  }

  get failedFiles() {
    return this.args.failedFiles ?? [];
  }

  // With one file the diagram is shown right away; with more, on request
  isPreviewShown = (review) =>
    this.reviews.length === 1
      ? !this.togglePreviews.includes(review)
      : this.togglePreviews.includes(review);

  @action
  togglePreview(review) {
    this.togglePreviews = this.togglePreviews.includes(review)
      ? this.togglePreviews.filter((r) => r !== review)
      : [...this.togglePreviews, review];
  }

  @action
  toggle(review, result, checked) {
    review.toggle(result, checked);
  }

  allSelected = (review, results) => review.selectionState(results) === 'all';

  someSelected = (review, results) => review.selectionState(results) === 'some';

  @action
  setSelected(review, results, checked) {
    review.setSelected(results, checked);
  }
}
