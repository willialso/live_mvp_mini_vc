export interface PriceData {
  price: number;
  timestamp: bigint;
  source: string;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  bid: number;
  ask: number;
  confidence: number;
}

export interface AggregatedPrice {
  price: number;
  timestamp: bigint;
  volatility: number;
  confidence: number;
  source: string;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  trade_count: bigint;
  last_update: bigint;
}

export interface PriceFeedService {
  get_current_price: () => Promise<AggregatedPrice>;
  get_price_history: () => Promise<PriceData[]>;
  fetch_live_price: () => Promise<{ Ok: null } | { Err: string }>;
  calculate_volatility: () => Promise<number>;
  pause_price_feed: () => Promise<{ Ok: null } | { Err: string }>;
  resume_price_feed: () => Promise<{ Ok: null } | { Err: string }>;
  get_price_feed_status: () => Promise<boolean>;
}

export const idlFactory = ({ IDL }: any) => {
  const PriceData = IDL.Record({
    'price': IDL.Float64,
    'timestamp': IDL.Nat64,
    'source': IDL.Text,
    'volume_24h': IDL.Float64,
    'high_24h': IDL.Float64,
    'low_24h': IDL.Float64,
    'bid': IDL.Float64,
    'ask': IDL.Float64,
    'confidence': IDL.Float64,
  });
  
  const AggregatedPrice = IDL.Record({
    'price': IDL.Float64,
    'timestamp': IDL.Nat64,
    'volatility': IDL.Float64,
    'confidence': IDL.Float64,
    'source': IDL.Text,
    'volume_24h': IDL.Float64,
    'high_24h': IDL.Float64,
    'low_24h': IDL.Float64,
    'trade_count': IDL.Nat64,
    'last_update': IDL.Nat64,
  });
  
  return IDL.Service({
    'get_current_price': IDL.Func([], [AggregatedPrice], ['query']),
    'get_price_history': IDL.Func([], [IDL.Vec(PriceData)], ['query']),
    'fetch_live_price': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'calculate_volatility': IDL.Func([], [IDL.Float64], ['query']),
    'pause_price_feed': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'resume_price_feed': IDL.Func([], [IDL.Variant({ 'Ok': IDL.Null, 'Err': IDL.Text })], []),
    'get_price_feed_status': IDL.Func([], [IDL.Bool], ['query']),
  });
};
