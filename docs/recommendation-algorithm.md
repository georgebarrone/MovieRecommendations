# How the recommendations work

The movie picks, "more like this", "Surprise Me", and genre or actor search are ranked by our own code in
`src/recommender.js`. It is a set of hand-written scoring rules. It uses no AI, no trained model, and none of TMDB's own
"similar" or "recommendations" lists. TMDB supplies facts only. Gemini is used only by the chatbot.

## The steps

1. **Read the picks.** For each pick (up to 6) we load themes (TMDB keywords), genres, director, writers, cast, age
   rating, and year. Production trivia and mood tags such as "sequel" or "amused" are dropped.
2. **Measure how telling each theme is.** We ask TMDB how many movies carry a theme. "Heist" is rarer than "friendship",
   so sharing it counts for more. This is inverse document frequency, a standard search technique. Tags on fewer than 12
   movies get no extra credit, because they are often incidental. Places count for about a third as much.
3. **Gather candidates.** Several searches run at once: each theme, each director and writer, lead actors, genre
   combinations, and one pick's themes in another pick's genre.
4. **Shortlist and check.** The best 26 candidates get a full lookup. Every filter and safety rule is checked again here.
5. **Score.** Each candidate is compared with every pick, then quality and taste are added (table below).
6. **Choose the final three.** We add one movie at a time and take points off for being too similar to those already
   chosen. When picks are unrelated, this helps each one get represented.
7. **Explain.** The reason shown is built from the shared traits found in step 5, so it cannot claim a link that is not
   in TMDB's data.

## The weights

All of these are in `WEIGHTS` at the top of `src/recommender.js`.

| Weight | Value | What it does |
|---|---|---|
| `themes` | 0.42 | Shared keywords, weighted by rarity |
| `genres` | 0.24 | Shared genres; "western" counts for more than "drama" |
| `people` | 0.16 | Shared director (strongest), writers, or top-five cast |
| `audience` | 0.10 | Closeness of US age rating |
| `era` | 0.08 | Closeness of release year |
| `bridgeDecay` | 0.75 | Best-matching pick counts fully, the next 0.75, then 0.56... Higher favors movies that suit every pick |
| `relevance` | 0.80 | Share of the final score that comes from matching the picks |
| `quality` | 0.14 | Share that comes from ratings |
| `tasteLiked` / `tasteDisliked` | +0.12 / -0.16 | Largest nudge at normal strength; a 5-star or 1-star rating nudges slightly more |
| `blockbusterPenalty` | 0.05 | Largest deduction for the most-voted movies |
| `sequelPenalty` / `sameSeriesPenalty` | 0.07 / 0.30 | Deduction for sequels, and for series entries or remakes of a pick |
| `diversity` / `pickCoverage` | 0.22 / 0.05 | How strongly the final list avoids repeating itself |
| `priorVotes` / `priorRating` | 400 / 6.4 | Every rating is averaged with 400 imaginary votes of 6.4, so ten perfect votes prove little |

**Taste.** Star ratings beat the like button: 4-5 pulls similar movies up, 1-2 pushes them down, 3 is neutral. "Want to
watch" is a mild plus. The closest match on each side is what counts, and it is judged mostly on themes and people, so
disliking one horror movie does not ban horror.

**Surprise Me.** This draws on up to two saved favorites and picks at random among the best matches, with better matches
more likely. With no saved taste it draws a well-rated movie with 300 to 6,000 votes, so mostly not a blockbuster.

**Match score.** The 0-100 figure is a scaled score, not a probability. Without picks (searches, or Surprise Me with no
saved taste) it mainly reflects ratings and focus, so do not compare it with a score from picks.

## Tuning

- Change one weight at a time, keep the first five adding up to 1, and run `node --test test/recommender.test.js`.
- Too many famous movies: raise `blockbusterPenalty` or lower `quality`. Results too alike: raise `diversity`.
- An odd word keeps showing up as a theme: add it to `GENERIC_KEYWORDS` (ignored) or `UNSPOKEN_KEYWORD_PATTERN` (scored
  but not shown).

## Limits

- **It is only as good as TMDB's tags.** Obscure movies have few, so results for them are weaker. Different tags for
  the same idea ("heist", "bank robbery") do not match each other.
- It does not learn from other visitors, and it cannot judge tone, humor, or style.
- Results are English-language, US-rated G to R, released, and have a poster. Picks can be in any language.
- **Filters are never loosened.** Tight ones can return fewer than three movies, or none.
- Lookups that are too slow are skipped, so the same picks can occasionally give slightly different results.
- At most 90 TMDB calls per request, 22 at a time across all visitors. Answers are kept in memory for 24 hours
  (1,500 entries at most).

## TMDB's terms (last updated October 20, 2023; checked December 2026)

This is a summary, not legal advice. Read the [API terms](https://www.themoviedb.org/api-terms-of-use).

- **Caching:** nothing may be kept longer than 6 months. We keep it for 24 hours.
- **AI:** the terms bar using TMDB content "in connection with" a machine learning or AI based application. This engine is
  fixed arithmetic with nothing trained, which is why it was built this way. **The Gemini chatbot is a separate question:**
  sending TMDB data to it, or running it in the same app, may fall under that rule. Ask TMDB before relying on it.
- **Commercial use:** needs a written agreement. TMDB's examples include sites earning revenue through recommending movies.
- **Credit:** the site must show the TMDB logo and this notice: "This website uses TMDB and the TMDB APIs but is not
  endorsed, certified, or otherwise approved by TMDB."
- **Rate limits:** TMDB describes a ceiling of [roughly 40 requests a second](https://developer.themoviedb.org/docs/rate-limiting)
  that can change.

## Sources

- Matching on item content and TF-IDF: [Recommender Systems: A Primer](https://arxiv.org/pdf/2302.02579),
  [Pazzani and Billsus](https://cs.fit.edu/~pkc/apweb/related/pazzani07aw.pdf)
- Diversity re-ranking (MMR): [Re-ranking Based Diversification](https://arxiv.org/pdf/1906.11285)
- Rating shrinkage: [Bayesian averages](https://arpitbhayani.me/blogs/bayesian-average)
- Popularity bias: [Abdollahpouri et al., 2019](https://arxiv.org/pdf/1907.13286)
