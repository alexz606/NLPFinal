# IMDB Large Movie Review Dataset (Maas et al., 2011): NOT USED

**Status:** the plan (`docs/plan.md`) uses no IMDB data. The cased entity showcase is covered by the inaugural speeches and songs. Keep this note only as background in case the lead reconsiders.

From the Hugging Face dataset card (`stanfordnlp/imdb`):
> "This is a dataset for binary sentiment classification containing substantially more data than previous benchmark datasets. We provide a set of 25,000 highly polar movie reviews for training, and 25,000 for testing. There is additional unlabeled data for use as well."

| Split | Examples |
|---|---|
| train | 25,000 |
| test | 25,000 |
| unsupervised | 50,000 |

- Download about 84 MB (parquet); generated dataset 133 MB.
- Parquet URLs (HF API): `https://huggingface.co/api/datasets/stanfordnlp/imdb/parquet/plain_text/test/0.parquet` (and `train`, `unsupervised`).
- Fields: `text`, `label` (0 = neg, 1 = pos).
- Text keeps its **original case** and contains HTML line breaks (`<br /><br />`). Replace them with paragraph breaks, which also gives real paragraphs for sectioning.
- License on the card: "other". Homepage: http://ai.stanford.edu/~amaas/data/sentiment/.

## Should we use it?
- Too big to download and process in every Netlify build. Use it only if the team wants a **cased entity showcase**: pick e.g. 100 test reviews offline, store them as a small JSONL file in `data/` with a credits line, and analyze them in the build. Orchestrator decides; check the license note first.
- Not needed for evaluation (movie_reviews + sentence_polarity cover that).

## Citation
Maas, A. L., Daly, R. E., Pham, P. T., Huang, D., Ng, A. Y., & Potts, C. (2011). *Learning Word Vectors for Sentiment Analysis.* Proceedings of ACL-HLT 2011.

## Sources
- https://huggingface.co/datasets/stanfordnlp/imdb
- http://ai.stanford.edu/~amaas/data/sentiment/
