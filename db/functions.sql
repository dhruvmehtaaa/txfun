-- Atomic bet placement RPC
CREATE OR REPLACE FUNCTION place_bet(
    p_user_id UUID,
    p_market_id UUID,
    p_bet_option_id UUID,
    p_amount DECIMAL,
    p_odds DECIMAL
) RETURNS JSON AS $$
DECLARE
    v_balance DECIMAL;
    v_bet_id UUID;
BEGIN
    -- FOR UPDATE locks the row - prevents concurrent overdrafts
    SELECT wallet_balance INTO v_balance FROM profiles
    WHERE id = p_user_id FOR UPDATE;

    IF v_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    UPDATE profiles SET wallet_balance = wallet_balance - p_amount WHERE id = p_user_id;

    INSERT INTO bets (user_id, market_id, bet_option_id, amount, odds_at_placement)
    VALUES (p_user_id, p_market_id, p_bet_option_id, p_amount, p_odds)
    RETURNING id INTO v_bet_id;

    UPDATE bet_options SET total_amount_bet = total_amount_bet + p_amount WHERE id = p_bet_option_id;
    UPDATE markets SET total_pool = total_pool + p_amount WHERE id = p_market_id;

    INSERT INTO transactions (user_id, type, amount, description, reference_id)
    VALUES (p_user_id, 'bet', p_amount, 'Bet placed', v_bet_id);

    RETURN json_build_object('bet_id', v_bet_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Market settlement RPC with early bird bonus
CREATE OR REPLACE FUNCTION settle_market(
    p_market_id UUID,
    p_winning_option_id UUID
) RETURNS VOID AS $$
DECLARE
    bet RECORD;
    v_payout DECIMAL;
    v_winning_label TEXT;
    v_created_at TIMESTAMPTZ;
    v_cutoff TIMESTAMPTZ;
    v_is_early BOOLEAN;
BEGIN
    SELECT label INTO v_winning_label FROM bet_options WHERE id = p_winning_option_id;
    SELECT created_at INTO v_created_at FROM markets WHERE id = p_market_id;
    v_cutoff := v_created_at + INTERVAL '30 minutes';

    FOR bet IN
        SELECT b.id, b.user_id, b.amount, b.odds_at_placement, b.placed_at
        FROM bets b
        WHERE b.market_id = p_market_id
          AND b.bet_option_id = p_winning_option_id
          AND b.status = 'pending'
    LOOP
        v_is_early := bet.placed_at < v_cutoff;
        v_payout := bet.amount * bet.odds_at_placement;
        IF v_is_early THEN
            v_payout := v_payout * 1.10;
        END IF;

        -- Mark as won but DON'T auto-pay - user must redeem manually
        UPDATE bets SET status = 'won', payout = v_payout, settled_at = NOW() WHERE id = bet.id;
    END LOOP;

    UPDATE bets SET status = 'lost', payout = 0, settled_at = NOW()
    WHERE market_id = p_market_id
      AND bet_option_id != p_winning_option_id
      AND status = 'pending';

    UPDATE markets SET status = 'settled', result = v_winning_label, updated_at = NOW()
    WHERE id = p_market_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Wallet top-up RPC (admin only)
CREATE OR REPLACE FUNCTION topup_wallet(
    p_user_id UUID,
    p_amount DECIMAL,
    p_admin_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    v_is_admin BOOLEAN;
BEGIN
    SELECT EXISTS(SELECT 1 FROM profiles WHERE id = p_admin_id AND role = 'admin') INTO v_is_admin;
    IF NOT v_is_admin THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    UPDATE profiles SET wallet_balance = wallet_balance + p_amount WHERE id = p_user_id;
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (p_user_id, 'topup', p_amount, 'Wallet top-up');

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;