// The organizations on the landing page's logo strip, apart from the app's constants so a visitor downloads only these.
export interface Organization {
  name: string;
  domain: string;
  logo?: string;
}

// Logos are served from belluh.com itself (public/logos), copied from Wikimedia Commons. Hotlinking Wikimedia got
// rate-limited (429) under load, which is why some logos used to fall back to plain text.
export const ORGANIZATIONS: Organization[] = [
  // Universities
  { 
    name: 'Oxford',
    domain: 'ox.ac.uk',
    logo: '/logos/ox-ac-uk.png'
  },
  { 
    name: 'Harvard',
    domain: 'harvard.edu',
    logo: '/logos/harvard-edu.png'
  },
  { 
    name: 'Yale',
    domain: 'yale.edu',
    logo: '/logos/yale-edu.png'
  },
  { 
    name: 'Princeton',
    domain: 'princeton.edu',
    logo: '/logos/princeton-edu.png'
  },
  { 
    name: 'Penn',
    domain: 'upenn.edu',
    logo: '/logos/upenn-edu.png'
  },
  { 
    name: 'Cornell',
    domain: 'cornell.edu',
    logo: '/logos/cornell-edu.png'
  },
  { 
    name: 'USC',
    domain: 'usc.edu',
    logo: '/logos/usc-edu.png'
  },
  { 
    name: 'UCLA',
    domain: 'ucla.edu',
    logo: '/logos/ucla-edu.png'
  },
  { 
    name: 'Cal',
    domain: 'berkeley.edu',
    logo: '/logos/berkeley-edu.png'
  },
  { 
    name: 'UNC',
    domain: 'unc.edu',
    logo: '/logos/unc-edu.png'
  },
  { 
    name: 'UMich',
    domain: 'umich.edu',
    logo: '/logos/umich-edu.png'
  },
  { 
    name: 'Waterloo',
    domain: 'uwaterloo.ca',
    logo: '/logos/uwaterloo-ca.png'
  },
  { 
    name: 'U of T',
    domain: 'utoronto.ca',
    logo: '/logos/utoronto-ca.png'
  },
  { 
    name: 'Rutgers',
    domain: 'rutgers.edu',
    logo: '/logos/rutgers-edu.png'
  },
  {
    name: 'Duke',
    domain: 'duke.edu',
    logo: '/logos/duke-edu.png'
  },
  {
    name: 'Stanford',
    domain: 'stanford.edu',
    logo: '/logos/stanford-edu.png'
  },
  {
    name: 'UChicago',
    domain: 'uchicago.edu',
    logo: '/logos/uchicago-edu.png'
  },
  { 
    name: 'MIT',
    domain: 'mit.edu',
    logo: '/logos/mit-edu.png'
  },
  { 
    name: 'Caltech',
    domain: 'caltech.edu',
    logo: '/logos/caltech-edu.png'
  },
  { 
    name: 'UCSB',
    domain: 'ucsb.edu',
    logo: '/logos/ucsb-edu.png'
  },
  { 
    name: 'Purdue',
    domain: 'purdue.edu',
    logo: '/logos/purdue-edu.png'
  },
  { 
    name: 'UT Austin',
    domain: 'utexas.edu',
    logo: '/logos/utexas-edu.png'
  },
  { 
    name: 'Harvey Mudd',
    domain: 'hmc.edu',
    logo: '/logos/hmc-edu.png'
  },
  { 
    name: 'Pomona',
    domain: 'pomona.edu',
    logo: '/logos/pomona-edu.png'
  },
  { 
    name: 'Claremont McKenna',
    domain: 'cmc.edu',
    logo: '/logos/cmc-edu.png'
  },
  { 
    name: 'Williams',
    domain: 'williams.edu',
    logo: '/logos/williams-edu.png'
  },
  { 
    name: 'Amherst',
    domain: 'amherst.edu',
    logo: '/logos/amherst-edu.png'
  },
  { 
    name: 'Swarthmore',
    domain: 'swarthmore.edu',
    logo: '/logos/swarthmore-edu.png'
  },
  { 
    name: 'Colorado College',
    domain: 'coloradocollege.edu',
    logo: '/logos/coloradocollege-edu.png'
  },
  { 
    name: 'ETH Zurich',
    domain: 'ethz.ch',
    logo: '/logos/ethz-ch.png'
  },
  { 
    name: 'HKU',
    domain: 'hku.hk',
    logo: '/logos/hku-hk.png'
  },
  { 
    name: 'Peking University',
    domain: 'pku.edu.cn',
    logo: '/logos/pku-edu-cn.png'
  },
  { 
    name: 'Tsinghua',
    domain: 'tsinghua.edu.cn',
    logo: '/logos/tsinghua-edu-cn.png'
  },
  { 
    name: 'Fudan',
    domain: 'fudan.edu.cn',
    logo: '/logos/fudan-edu-cn.png'
  },
  { 
    name: 'Shanghai Jiao Tong',
    domain: 'sjtu.edu.cn',
    logo: '/logos/sjtu-edu-cn.png'
  },
  { 
    name: 'Wuhan University',
    domain: 'whu.edu.cn',
    logo: '/logos/whu-edu-cn.png'
  },
  // Tech & Finance
  {
    name: 'Amazon',
    domain: 'amazon.com',
    logo: '/logos/amazon-com.png'
  },
  {
    name: 'Microsoft',
    domain: 'microsoft.com',
    logo: '/logos/microsoft-com.png'
  },
  { 
    name: 'Google',
    domain: 'google.com',
    logo: '/logos/google-com.png'
  },
  { 
    name: 'Meta',
    domain: 'meta.com',
    logo: '/logos/meta-com.png'
  },
  { 
    name: 'OpenAI',
    domain: 'openai.com',
    logo: '/logos/openai-com.png'
  },
  { 
    name: 'Anthropic',
    domain: 'anthropic.com',
    logo: '/logos/anthropic-com.png'
  },
  { 
    name: 'Cognition',
    domain: 'cognition.ai',
    logo: '/logos/cognition-ai.png'
  },
  { 
    name: 'xAI',
    domain: 'x.ai',
    logo: '/logos/x-ai.png'
  },
  { 
    name: 'Databricks',
    domain: 'databricks.com',
    logo: '/logos/databricks-com.png'
  },
  { 
    name: 'Perplexity',
    domain: 'perplexity.ai',
    logo: '/logos/perplexity-ai.png'
  },
  { 
    name: 'Apple',
    domain: 'apple.com',
    logo: '/logos/apple-com.png'
  },
  { 
    name: 'Samsung',
    domain: 'samsung.com',
    logo: '/logos/samsung-com.png'
  },
  { 
    name: 'NVIDIA',
    domain: 'nvidia.com',
    logo: '/logos/nvidia-com.png'
  },
  { 
    name: 'TSMC',
    domain: 'tsmc.com',
    logo: '/logos/tsmc-com.png'
  },
  { 
    name: 'SpaceX',
    domain: 'spacex.com',
    logo: '/logos/spacex-com.png'
  },
  { 
    name: 'Palantir',
    domain: 'palantir.com',
    logo: '/logos/palantir-com.png'
  },
  { 
    name: 'Jane Street',
    domain: 'janestreet.com',
    logo: '/logos/janestreet-com.png'
  },
  { 
    name: 'Hudson River Trading',
    domain: 'hudsonrivertrading.com',
    logo: '/logos/hudsonrivertrading-com.png'
  },
  { 
    name: 'Citadel',
    domain: 'citadel.com',
    logo: '/logos/citadel-com.png'
  },
  { 
    name: 'J.P. Morgan',
    domain: 'jpmorgan.com',
    logo: '/logos/jpmorgan-com.png'
  },
  { 
    name: 'Goldman Sachs',
    domain: 'goldmansachs.com',
    logo: '/logos/goldmansachs-com.png'
  },
  { 
    name: 'Coinbase',
    domain: 'coinbase.com',
    logo: '/logos/coinbase-com.png'
  },
  { 
    name: 'Stripe',
    domain: 'stripe.com',
    logo: '/logos/stripe-com.png'
  },
  { 
    name: 'Airbnb',
    domain: 'airbnb.com',
    logo: '/logos/airbnb-com.png'
  },
  { 
    name: 'Uber',
    domain: 'uber.com',
    logo: '/logos/uber-com.png'
  },
  { 
    name: 'Lyft',
    domain: 'lyft.com',
    logo: '/logos/lyft-com.png'
  },
  { 
    name: 'TikTok',
    domain: 'tiktok.com',
    logo: '/logos/tiktok-com.png'
  },
  { 
    name: 'Tencent',
    domain: 'tencent.com',
    logo: '/logos/tencent-com.png'
  },
  { 
    name: 'Snapchat',
    domain: 'snapchat.com',
    logo: '/logos/snapchat-com.png'
  },
  { 
    name: 'Tinder',
    domain: 'tinder.com',
    logo: '/logos/tinder-com.png'
  },
  { 
    name: 'Hinge',
    domain: 'hinge.co',
    logo: '/logos/hinge-co.png'
  },
  { 
    name: 'Grindr',
    domain: 'grindr.com',
    logo: '/logos/grindr-com.png'
  },
  { 
    name: 'Tantan',
    domain: 'tantanapp.com',
    logo: '/logos/tantanapp-com.png'
  },
  { 
    name: 'Soul',
    domain: 'soulapp.cn',
    logo: '/logos/soulapp-cn.png'
  },
  { 
    name: 'Discord',
    domain: 'discord.com',
    logo: '/logos/discord-com.png'
  },
  { 
    name: 'Spotify',
    domain: 'spotify.com',
    logo: '/logos/spotify-com.png'
  },
  { 
    name: 'HP',
    domain: 'hp.com',
    logo: '/logos/hp-com.png'
  },
  { 
    name: 'Nike',
    domain: 'nike.com',
    logo: '/logos/nike-com.png'
  },
  { 
    name: 'Adidas',
    domain: 'adidas.com',
    logo: '/logos/adidas-com.png'
  },
  { 
    name: 'Under Armour',
    domain: 'underarmour.com',
    logo: '/logos/underarmour-com.png'
  },
  { 
    name: 'Pfizer',
    domain: 'pfizer.com',
    logo: '/logos/pfizer-com.png'
  },
  { 
    name: 'Eli Lilly',
    domain: 'lilly.com',
    logo: '/logos/lilly-com.png'
  },
  { 
    name: 'Johnson & Johnson',
    domain: 'jnj.com',
    logo: '/logos/jnj-com.png'
  },
  { 
    name: 'Merck',
    domain: 'merck.com',
    logo: '/logos/merck-com.png'
  },
  { 
    name: 'Novo Nordisk',
    domain: 'novonordisk.com',
    logo: '/logos/novonordisk-com.png'
  },
  { 
    name: 'Roche',
    domain: 'roche.com',
    logo: '/logos/roche-com.png'
  },
  { 
    name: 'Novartis',
    domain: 'novartis.com',
    logo: '/logos/novartis-com.png'
  },
  { 
    name: 'AstraZeneca',
    domain: 'astrazeneca.com',
    logo: '/logos/astrazeneca-com.png'
  },
  { 
    name: 'Sanofi',
    domain: 'sanofi.com',
    logo: '/logos/sanofi-com.png'
  },
  { 
    name: 'GSK',
    domain: 'gsk.com',
    logo: '/logos/gsk-com.png'
  },
  { 
    name: 'Bristol Myers Squibb',
    domain: 'bms.com',
    logo: '/logos/bms-com.png'
  },
  { 
    name: 'Amgen',
    domain: 'amgen.com',
    logo: '/logos/amgen-com.png'
  },
  { 
    name: 'Gilead',
    domain: 'gilead.com',
    logo: '/logos/gilead-com.png'
  },
  { 
    name: 'Vertex',
    domain: 'vrtx.com',
    logo: '/logos/vrtx-com.png'
  },
  { 
    name: 'Sinopharm',
    domain: 'sinopharm.com',
    logo: '/logos/sinopharm-com.png'
  },
];
