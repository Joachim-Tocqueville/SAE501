package com.TDB_GRP4.jpo.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;

import org.springframework.stereotype.Service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

/** Transforme un texte (ici le lien de présence d'un atelier) en image PNG de QR code. */
@Service
public class QrCodeService {

    public byte[] png(String contenu, int taille) {
        try {
            BitMatrix matrice = new QRCodeWriter().encode(contenu, BarcodeFormat.QR_CODE, taille, taille);
            ByteArrayOutputStream sortie = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrice, "PNG", sortie);
            return sortie.toByteArray();
        } catch (WriterException e) {
            throw new IllegalStateException("Impossible de générer le QR code", e);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
