-- Function to redeem a won bet and add winnings to wallet
CREATE OR REPLACE FUNCTION redeem_bet(
    p_bet_id UUID,
    p_user_id UUID
) RETURNS VOID AS $$
DECLARE
    v_payout DECIMAL;
BEGIN
    -- Get payout amount and lock the row
    SELECT b.payout INTO v_payout
    FROM bets b
    WHERE b.id = p_bet_id
      AND b.user_id = p_user_id
      AND b.status = 'won'
      AND b.redeemed_at IS NULL
      AND b.payout > 0
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Bet not eligible for redemption';
    END IF;

    -- Add winnings to wallet
    UPDATE profiles
    SET wallet_balance = wallet_balance + v_payout
    WHERE id = p_user_id;

    -- Mark bet as redeemed
    UPDATE bets
    SET redeemed_at = NOW()
    WHERE id = p_bet_id;

    -- Record transaction
    INSERT INTO transactions (user_id, type, amount, description, reference_id)
    VALUES (p_user_id, 'win', v_payout, 'Bet winnings redeemed', p_bet_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;