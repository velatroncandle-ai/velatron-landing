import os
import time
from dotenv import load_dotenv

load_dotenv()

APP_VERSION = str(int(time.time()))


def _env(key: str, default: str = "") -> str:
    return os.environ.get(key, default).strip()


TOKEN_MINT = _env("TOKEN_MINT", "9Z3FmHsMvETwt42RS5U5bQ6HWztorCNgbjzAWRGPpump")
MERCHANT_WALLET = _env("MERCHANT_WALLET", "")
RPC_URL = _env("RPC_URL", "https://api.mainnet-beta.solana.com")
PUBLIC_RPC_URL = _env("PUBLIC_RPC_URL", "https://api.mainnet-beta.solana.com")
ALCHEMY_API_KEY = _env("ALCHEMY_API_KEY", "")

ADMIN_USER = _env("ADMIN_USER", "admin")
ADMIN_PASS = _env("ADMIN_PASS", "")

FLASK_DEBUG = _env("FLASK_DEBUG", "0") in ("1", "true", "True")


def public_config() -> dict:
    return {
        "tokenMint": TOKEN_MINT,
        "merchantWallet": MERCHANT_WALLET,
        "rpcUrl": PUBLIC_RPC_URL,
    }
