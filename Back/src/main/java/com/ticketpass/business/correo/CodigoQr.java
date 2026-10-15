package com.ticketpass.business.correo;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.qrcode.QRCodeWriter;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Map;
import javax.imageio.ImageIO;

/** Genera el QR de una entrada como PNG, para adjuntarlo dentro del mail (los clientes de correo no ejecutan JS). */
final class CodigoQr {
    private CodigoQr() {}

    static byte[] png(String contenido, int lado) {
        try {
            var matriz = new QRCodeWriter().encode(contenido, BarcodeFormat.QR_CODE, lado, lado, Map.of(EncodeHintType.MARGIN, 2, EncodeHintType.CHARACTER_SET, "UTF-8"));
            var imagen = new BufferedImage(lado, lado, BufferedImage.TYPE_INT_RGB);
            for (int x = 0; x < lado; x++)
                for (int y = 0; y < lado; y++)
                    imagen.setRGB(x, y, matriz.get(x, y) ? 0x000000 : 0xFFFFFF);
            var salida = new ByteArrayOutputStream();
            ImageIO.write(imagen, "png", salida);
            return salida.toByteArray();
        } catch (WriterException e) {
            throw new IllegalStateException("No se pudo generar el QR", e);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
