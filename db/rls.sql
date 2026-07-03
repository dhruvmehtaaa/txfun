-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bet_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Users see only their own financial data
CREATE POLICY own_bets ON bets FOR ALL USING (auth.uid() = user_id);
CREATE POLICY own_txns ON transactions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY own_profile ON profiles FOR ALL USING (auth.uid() = id);

-- Everyone can read public data (needed for displaying odds)
CREATE POLICY pub_matches ON matches FOR SELECT USING (true);
CREATE POLICY pub_markets ON markets FOR SELECT USING (true);
CREATE POLICY pub_options ON bet_options FOR SELECT USING (true);