import Snoowrap, { Submission, Comment } from 'snoowrap';
import { Signal, SUBREDDIT_TO_MARKET } from './types';
import { v4 as uuidv4 } from 'uuid';
import { hasHighSignalPhrase } from './scoring';

/**
 * Initialize Reddit client
 */
export function initRedditClient(): Snoowrap | null {
  const {
    REDDIT_CLIENT_ID,
    REDDIT_CLIENT_SECRET,
    REDDIT_USERNAME,
    REDDIT_PASSWORD,
  } = process.env;

  if (!REDDIT_CLIENT_ID || !REDDIT_CLIENT_SECRET || !REDDIT_USERNAME || !REDDIT_PASSWORD) {
    console.warn('Reddit credentials not configured');
    return null;
  }

  return new Snoowrap({
    userAgent: 'business-finder/1.0.0',
    clientId: REDDIT_CLIENT_ID,
    clientSecret: REDDIT_CLIENT_SECRET,
    username: REDDIT_USERNAME,
    password: REDDIT_PASSWORD,
  });
}

/**
 * Scrape posts from a subreddit
 */
export async function scrapeSubreddit(
  reddit: Snoowrap,
  subredditName: string,
  options: {
    timeFilter?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
    limit?: number;
    includeComments?: boolean;
  } = {}
): Promise<Signal[]> {
  const {
    timeFilter = 'month',
    limit = 100,
    includeComments = true,
  } = options;

  const signals: Signal[] = [];
  const market = SUBREDDIT_TO_MARKET[subredditName.toLowerCase()];

  if (!market) {
    console.warn(`Unknown subreddit market: ${subredditName}`);
    return signals;
  }

  try {
    const subreddit = reddit.getSubreddit(subredditName);

    // Get top posts
    const posts = await subreddit.getTop({ time: timeFilter, limit });

    for (const post of posts) {
      // Check if post or title contains high-signal phrases or complaint indicators
      const combinedText = `${post.title} ${post.selftext}`;

      if (shouldIncludePost(combinedText)) {
        signals.push({
          id: uuidv4(),
          source: 'reddit',
          market,
          subreddit: subredditName,
          post_id: post.id,
          post_url: `https://reddit.com${post.permalink}`,
          title: post.title,
          body: post.selftext || post.title,
          author: post.author.name,
          upvotes: post.ups,
          comments_count: post.num_comments,
          created_at: new Date(post.created_utc * 1000),
        });
      }

      // Include relevant comments
      if (includeComments && post.num_comments > 0) {
        try {
          const comments = await post.comments.fetchAll({ amount: 50 });
          const relevantComments = extractRelevantComments(comments, market, subredditName);
          signals.push(...relevantComments);
        } catch (error) {
          console.error(`Error fetching comments for post ${post.id}:`, error);
        }
      }

      // Add delay to respect rate limits (60 requests/min = 1 per second)
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Also get recent posts (not just top)
    const newPosts = await subreddit.getNew({ limit: 50 });

    for (const post of newPosts) {
      const combinedText = `${post.title} ${post.selftext}`;

      if (shouldIncludePost(combinedText)) {
        // Check if we already have this post
        const exists = signals.some(s => s.post_id === post.id);
        if (!exists) {
          signals.push({
            id: uuidv4(),
            source: 'reddit',
            market,
            subreddit: subredditName,
            post_id: post.id,
            post_url: `https://reddit.com${post.permalink}`,
            title: post.title,
            body: post.selftext || post.title,
            author: post.author.name,
            upvotes: post.ups,
            comments_count: post.num_comments,
            created_at: new Date(post.created_utc * 1000),
          });
        }
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
    }

  } catch (error) {
    console.error(`Error scraping r/${subredditName}:`, error);
  }

  return signals;
}

/**
 * Extract relevant comments from a post
 */
function extractRelevantComments(
  comments: Comment[],
  market: 'raleigh_durham' | 'bergen_county',
  subreddit: string
): Signal[] {
  const signals: Signal[] = [];

  for (const comment of comments) {
    if (comment.body && shouldIncludePost(comment.body)) {
      signals.push({
        id: uuidv4(),
        source: 'reddit',
        market,
        subreddit,
        post_id: comment.id,
        post_url: `https://reddit.com${comment.permalink}`,
        body: comment.body,
        author: comment.author?.name,
        upvotes: comment.ups,
        created_at: new Date(comment.created_utc * 1000),
      });
    }
  }

  return signals;
}

/**
 * Determine if a post/comment should be included based on content
 */
function shouldIncludePost(text: string): boolean {
  const lowerText = text.toLowerCase();

  // Exclude filters
  const excludeKeywords = [
    'restaurant', 'food', 'bar', 'cafe', 'coffee',
    'pet', 'dog', 'cat', 'vet', 'animal',
    'political', 'election', 'vote', 'trump', 'biden',
    'snake', 'reptile' // HARD NO
  ];

  for (const keyword of excludeKeywords) {
    if (lowerText.includes(keyword)) {
      return false;
    }
  }

  // Include if it has high-signal phrases
  if (hasHighSignalPhrase(text)) {
    return true;
  }

  // Include if it contains service-related keywords
  const serviceKeywords = [
    'recommend', 'looking for', 'need help', 'anyone know',
    'service', 'repair', 'fix', 'install', 'clean', 'maintenance',
    'handyman', 'contractor', 'company', 'business',
    'reliable', 'professional', 'experienced', 'licensed'
  ];

  for (const keyword of serviceKeywords) {
    if (lowerText.includes(keyword)) {
      return true;
    }
  }

  return false;
}

/**
 * Scrape all configured subreddits
 */
export async function scrapeAllSubreddits(
  timeFilter: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all' = 'month'
): Promise<Signal[]> {
  const reddit = initRedditClient();

  if (!reddit) {
    console.error('Reddit client not initialized');
    return [];
  }

  const subreddits = Object.keys(SUBREDDIT_TO_MARKET);
  const allSignals: Signal[] = [];

  for (const subreddit of subreddits) {
    console.log(`Scraping r/${subreddit}...`);
    const signals = await scrapeSubreddit(reddit, subreddit, { timeFilter });
    allSignals.push(...signals);
    console.log(`Found ${signals.length} signals from r/${subreddit}`);

    // Add delay between subreddits
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  return allSignals;
}
