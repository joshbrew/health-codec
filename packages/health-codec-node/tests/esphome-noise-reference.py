"""Test-only independent Noise implementation. Produces deterministic vectors and optional real TCP protocol peers. Not shipped as a backend."""
import sys,json,base64
from noise.connection import NoiseConnection,Keypair
from importlib.metadata import version
def noise(responder=False,private=None):
    n=NoiseConnection.from_name(b'Noise_NNpsk0_25519_ChaChaPoly_SHA256')
    n.set_as_responder() if responder else n.set_as_initiator()
    n.set_psks(bytes(range(1,33)))
    n.set_prologue(b'NoiseAPIInit\0\0')
    if private is not None:n.set_keypair_from_private_bytes(Keypair.EPHEMERAL,private)
    n.start_handshake();return n
if __name__=='__main__':
    a=noise(False,bytes(range(32)));b=noise(True,bytes(range(32,64)))
    first=bytes(a.write_message());b.read_message(first);second=bytes(b.write_message());a.read_message(second)
    clear=bytes.fromhex('001900050d00000000')
    sent=[bytes(a.encrypt(clear)).hex() for _ in range(3)]
    received=[bytes(b.encrypt(clear)).hex() for _ in range(3)]
    print(json.dumps({'reference':'noiseprotocol','version':version('noiseprotocol'),'psk':bytes(range(1,33)).hex(),'initiatorPrivate':bytes(range(32)).hex(),'first':first.hex(),'second':second.hex(),'handshakeHash':a.get_handshake_hash().hex(),'clear':clear.hex(),'sent':sent,'received':received},indent=2))

